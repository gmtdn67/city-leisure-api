import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { VenuesService } from './venues.service';
import { Public } from 'src/auth/decorators/public.decorators';
import { ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { Roles } from 'src/auth/decorators/roles.decorators';
import { CreateVenueDto } from './dto/create-venue-dto';
import { Role } from '@prisma/client'

@Controller('venues')
export class VenuesController {
    constructor(private venuesService: VenuesService) {}

    @Public()
    @Get()
    @ApiOperation({ summary: 'Список площадок города'})
    @ApiQuery({ name: 'city', required: false})
    findAll(@Query('city') city?: string) {
        return this.venuesService.findAll(city)
    }

    @Post()
    @Roles(Role.organizer, Role.moderator)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Добавить площадку'})
    create(@Body() dto: CreateVenueDto) {
        return this.venuesService.create(dto)
    }
}
