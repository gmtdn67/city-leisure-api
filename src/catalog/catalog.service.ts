import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class CatalogService {
    constructor(private prisma: PrismaService) {}

    getCategories() {
        return this.prisma.category.findMany({ orderBy: { name: 'asc'}})
    }
}
