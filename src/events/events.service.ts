import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { JwtUser } from '../auth/decorators/current-user.decorator';
import { CreateEventDto, UpdateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';

const EVENT_INCLUDE = {
  venue: true,
  categories: true,
  owner: { select: { id: true, email: true } },
} satisfies Prisma.EventInclude;

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  // 1. Публичная выдача с динамической сборкой Prisma-запроса
  async findPublic(query: QueryEventsDto) {
    if (query.dateFrom && query.dateTo && new Date(query.dateFrom) > new Date(query.dateTo)) {
      throw new BadRequestException('dateFrom не может быть позже dateTo');
    }
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException('minPrice не может быть больше maxPrice');
    }

    const now = new Date();
    const andConditions: Prisma.EventWhereInput[] = [
      { status: EventStatus.published },
      { endsAt: { gte: now } }, // только актуальные события
    ];

    if (query.city) {
      andConditions.push({ city: { equals: query.city, mode: 'insensitive' } });
    }
    if (query.category) {
      andConditions.push({ categories: { some: { slug: query.category } } });
    }
    if (query.dateFrom) {
      andConditions.push({ startsAt: { gte: new Date(query.dateFrom) } });
    }
    if (query.dateTo) {
      andConditions.push({ startsAt: { lte: new Date(query.dateTo) } });
    }
    if (query.minPrice !== undefined) {
      andConditions.push({ price: { gte: query.minPrice } });
    }
    if (query.maxPrice !== undefined) {
      andConditions.push({ price: { lte: query.maxPrice } });
    }

    const where: Prisma.EventWhereInput = { AND: andConditions };
    const orderBy: Prisma.EventOrderByWithRelationInput =
      query.sortBy === 'price'
        ? { price: query.sortOrder }
        : { startsAt: query.sortOrder };

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: EVENT_INCLUDE,
      }),
      this.prisma.event.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  // 2. Получение одной карточки (публика видит только published)
  async findOnePublic(id: number) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: EVENT_INCLUDE,
    });
    if (!event || event.status !== EventStatus.published) {
      throw new NotFoundException('Событие не найдено');
    }
    return event;
  }

  // 3. Черновики и события текущего организатора
  async findMyEvents(ownerId: number) {
    return this.prisma.event.findMany({
      where: { ownerId },
      orderBy: { updatedAt: 'desc' },
      include: EVENT_INCLUDE,
    });
  }

  // 4. Создание черновика (допускает неполные поля)
  async createDraft(ownerId: number, dto: CreateEventDto) {
    this.validateDatesOrder(dto.startsAt, dto.endsAt);
    await this.validateVenueAndCategories(dto.venueId, dto.categoryIds);

    return this.prisma.event.create({
      data: {
        title: dto.title,
        description: dto.description,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
        price: dto.price,
        ageRating: dto.ageRating,
        city: dto.city,
        status: EventStatus.draft,
        ownerId,
        venueId: dto.venueId,
        categories: dto.categoryIds
          ? { connect: dto.categoryIds.map((id) => ({ id })) }
          : undefined,
      },
      include: EVENT_INCLUDE,
    });
  }

  // 5. Редактирование карточки владельцем
  async update(id: number, user: JwtUser, dto: UpdateEventDto) {
    const event = await this.getOwnedEventOrThrow(id, user.sub);

    const nextStartsAt = dto.startsAt ? new Date(dto.startsAt) : event.startsAt;
    const nextEndsAt = dto.endsAt ? new Date(dto.endsAt) : event.endsAt;

    if (nextStartsAt && nextEndsAt && nextStartsAt >= nextEndsAt) {
      throw new BadRequestException('Дата начала должна быть раньше даты окончания');
    }

    // После начала события нельзя переносить его в прошлое
    const now = new Date();
    const alreadyStarted = event.startsAt && event.startsAt <= now;
    if (alreadyStarted && dto.startsAt && new Date(dto.startsAt) < now) {
      throw new BadRequestException('После начала события нельзя переносить его в прошлое');
    }

    await this.validateVenueAndCategories(dto.venueId, dto.categoryIds);

    return this.prisma.event.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
        price: dto.price,
        ageRating: dto.ageRating,
        city: dto.city,
        venueId: dto.venueId,
        categories: dto.categoryIds
          ? { set: dto.categoryIds.map((catId) => ({ id: catId })) }
          : undefined,
      },
      include: EVENT_INCLUDE,
    });
  }

  // 6. Команда публикации (draft -> published)
  async publish(id: number, user: JwtUser) {
    const event = await this.getOwnedEventOrThrow(id, user.sub);

    if (event.status !== EventStatus.draft) {
      throw new ConflictException(
        `Невозможно опубликовать событие из статуса "${event.status}"`,
      );
    }

    const missing: string[] = [];
    if (!event.description?.trim()) missing.push('description');
    if (!event.startsAt) missing.push('startsAt');
    if (!event.endsAt) missing.push('endsAt');
    if (event.price === null || event.price === undefined) missing.push('price');
    if (event.ageRating === null || event.ageRating === undefined) missing.push('ageRating');
    if (!event.city?.trim()) missing.push('city');
    if (!event.venueId) missing.push('venueId');
    if (!event.categories.length) missing.push('categories');

    if (missing.length > 0) {
      throw new BadRequestException({
        code: 'INCOMPLETE_EVENT',
        message: 'Для публикации не заполнены обязательные поля',
        details: { missingFields: missing },
      });
    }

    const now = new Date();
    if (event.startsAt! >= event.endsAt!) {
      throw new BadRequestException('Дата начала должна быть раньше даты окончания');
    }
    if (event.endsAt! <= now) {
      throw new BadRequestException('Нельзя опубликовать событие, которое уже завершилось');
    }

    const venueExists = await this.prisma.venue.findUnique({ where: { id: event.venueId! } });
    if (!venueExists) {
      throw new BadRequestException('Указанная площадка не существует');
    }

    return this.prisma.event.update({
      where: { id },
      data: { status: EventStatus.published, hiddenReason: null },
      include: EVENT_INCLUDE,
    });
  }

  // 7. Команда модераторского скрытия (published -> hidden)
  async hide(id: number, user: JwtUser, reason: string) {
    if (user.role !== Role.moderator) {
      throw new ForbiddenException('Скрывать события может только модератор');
    }

    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw new NotFoundException('Событие не найдено');

    if (event.status !== EventStatus.published) {
      throw new ConflictException(
        `Скрыть можно только опубликованное событие (текущий статус: "${event.status}")`,
      );
    }

    return this.prisma.event.update({
      where: { id },
      data: {
        status: EventStatus.hidden,
        hiddenReason: reason,
      },
      include: EVENT_INCLUDE,
    });
  }

  private async getOwnedEventOrThrow(id: number, userId: number) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: EVENT_INCLUDE,
    });
    if (!event) throw new NotFoundException('Событие не найдено');
    if (event.ownerId !== userId) {
      throw new ForbiddenException('Вы не являетесь владельцем этого события');
    }
    return event;
  }

  private validateDatesOrder(startsAt?: string, endsAt?: string) {
    if (startsAt && endsAt && new Date(startsAt) >= new Date(endsAt)) {
      throw new BadRequestException('Дата начала должна быть раньше даты окончания');
    }
  }

  private async validateVenueAndCategories(venueId?: number, categoryIds?: number[]) {
    if (venueId !== undefined) {
      const venue = await this.prisma.venue.findUnique({ where: { id: venueId } });
      if (!venue) throw new BadRequestException(`Площадка с id=${venueId} не найдена`);
    }
    if (categoryIds && categoryIds.length > 0) {
      const count = await this.prisma.category.count({ where: { id: { in: categoryIds } } });
      if (count !== categoryIds.length) {
        throw new BadRequestException('Одна или несколько категорий не существуют');
      }
    }
  }
}
