import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';
import { Public } from 'src/auth/decorators/public.decorators';

@ApiTags('Catalog')
@Controller('catalog')
export class CatalogController {
    constructor(private catalogService: CatalogService) {}

    @Public()
    @Get()
    @ApiOperation({ summary: 'Справочник категорий событий'})
    findAll() {
        return this.catalogService.getCategories()
    }
}
