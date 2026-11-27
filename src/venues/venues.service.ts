import { Injectable } from '@nestjs/common';
import { equals } from 'class-validator';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateVenueDto } from './dto/create-venue-dto';

@Injectable()
export class VenuesService {
    constructor(private prisma: PrismaService) {}

    findAll(city?: string) {
        return this.prisma.venue.findMany({
            where: city ? { city: { equals: city, mode: 'insensitive'}} : undefined,
            orderBy: {name: 'asc'}
        })
    }

    create(dto: CreateVenueDto) {
        return this.prisma.venue.create({ data: dto})
    }
}
