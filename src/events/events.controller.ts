import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Public } from '../auth/decorators/public.decorators';
import { Roles } from '../auth/decorators/roles.decorators';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtUser } from '../auth/decorators/current-user.decorator';
import { CreateEventDto, UpdateEventDto } from './dto/create-event.dto';
import { HideEventDto } from './dto/hide-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { EventsService } from './events.service';

@ApiTags('Events')
@Controller('events')
export class EventsController {
    constructor(private eventsService: EventsService) {}

    @Public()
    @Get()
    @ApiOperation({ summary: 'Публичный поиск актуальных опубликованных событий' })
    @ApiResponse({ status: 200, description: 'Страница событий { items, total, page, pageSize }' })
    @ApiResponse({ status: 400, description: 'Невалидные фильтры, даты или параметры пагинации' })
    findPublic(@Query() query: QueryEventsDto) {
        return this.eventsService.findPublic(query)
    }

    @Get('my')
    @Roles(Role.organizer)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Список всех карточек текущего организатора (включая черновики)' })
    findMy(@CurrentUser() user: JwtUser) {
        return this.eventsService.findMyEvents(user.sub);
    }

    @Public()
    @Get(':id')
    @ApiOperation({ summary: 'Публичная карточка события (только published)' })
    @ApiResponse({ status: 404, description: 'Событие не найдено, является черновиком или скрыто' })
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.eventsService.findOnePublic(id);
    }

    @Post()
    @Roles(Role.organizer)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Создать событие в статусе draft' })
    createDraft(@CurrentUser() user: JwtUser, @Body() dto: CreateEventDto) {
        return this.eventsService.createDraft(user.sub, dto);
    }

    @Patch(':id')
    @Roles(Role.organizer)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Редактировать собственное событие' })
    @ApiResponse({ status: 403, description: 'Попытка изменить чужую карточку' })
    update(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() user: JwtUser,
        @Body() dto: UpdateEventDto,
    ) {
        return this.eventsService.update(id, user, dto);
    }

    @Post(':id/publish')
    @Roles(Role.organizer)
    @HttpCode(HttpStatus.OK)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Опубликовать черновик (draft -> published)' })
    @ApiResponse({ status: 400, description: 'Карточка заполнена не полностью или даты некорректны' })
    @ApiResponse({ status: 409, description: 'Конфликт состояния' })
    publish(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtUser) {
        return this.eventsService.publish(id, user);
    }

    @Post(':id/hide')
    @Roles(Role.moderator)
    @HttpCode(HttpStatus.OK)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Скрыть опубликованное событие модератором (published -> hidden)' })
    @ApiResponse({ status: 409, description: 'Скрыть можно только published событие' })
    hide(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() user: JwtUser,
        @Body() dto: HideEventDto,
    ) {
        return this.eventsService.hide(id, user, dto.reason);
    }
}
