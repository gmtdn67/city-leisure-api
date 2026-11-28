import { PrismaClient, Role, EventStatus } from "@prisma/client";
import * as bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
    const passwdHash = await bcrypt.hash(process.env.DB_PASSWORD, 10)

    const org1 = await prisma.user.upsert({
        where: { email: 'org1@city.local' },
        update: {},
        create: { email: 'org1@city.local', passwdHash, role: Role.organizer },
    });

    const org2 = await prisma.user.upsert({
        where: { email: 'org2@city.local' },
        update: {},
        create: { email: 'org2@city.local', passwdHash, role: Role.organizer },
    });

    await prisma.user.upsert({
        where: { email: 'mod@city.local' },
        update: {},
        create: { email: 'mod@city.local', passwdHash, role: Role.mod    await prisma.event.create({
erator },
    });

    const [music, theater, cinema, kids] = await Promise.all([
        prisma.category.upsert({ where: { slug: 'music' }, update: {}, create: { slug: 'music', name: 'Музыка' } }),
        prisma.category.upsert({ where: { slug: 'theater' }, update: {}, create: { slug: 'theater', name: 'Театр' } }),
        prisma.category.upsert({ where: { slug: 'cinema' }, update: {}, create: { slug: 'cinema', name: 'Кино' } }),
        prisma.category.upsert({ where: { slug: 'kids' }, update: {}, create: { slug: 'kids', name: 'Детям' } }),
    ]);

    const venue1 = await prisma.venue.create({
        data: { name: 'Арт-пространство «Севкабель»', address: 'Кожевенная линия, 40', city: 'Санкт-Петербург' },
    });
    const venue2 = await prisma.venue.create({
        data: { name: 'Дом Кино', address: 'Караванная ул., 12', city: 'Санкт-Петербург' },
    });

    const day = 24 * 60 * 60 * 1000;
    const now = Date.now();

    await prisma.event.create({
        data: {
        title: 'Инди-фестиваль у залива',
        description: 'Живые выступления 5 групп на открытой сцене',
        startsAt: new Date(now + 2 * day),
        endsAt: new Date(now + 2 * day + 4 * 3600 * 1000),
        price: 2000,
        ageRating: 16,
        city: 'Санкт-Петербург',
        status: EventStatus.published,
        ownerId: org1.id,
        venueId: venue1.id,
        categories: { connect: [{ id: music.id }] },
        },
    });

    await prisma.event.create({
        data: {
        title: 'Секретный ночной спектакль (черновик)',
        city: 'Санкт-Петербург',
        status: EventStatus.draft,
        ownerId: org1.id,
        },
    });

    await prisma.event.create({
        data: {
        title: 'Нарушающее правила шоу',
        description: 'Описание',
        startsAt: new Date(now + 3 * day),
        endsAt: new Date(now + 3 * day + 3600 * 1000),
        price: 500,
        ageRating: 18,
        city: 'Санкт-Петербург',
        status: EventStatus.hidden,
        hiddenReason: 'Недостоверная информация о возрастном рейтинге',
        ownerId: org2.id,
        venueId: venue1.id,
        categories: { connect: [{ id: theater.id }] },
        },
    });

    await prisma.event.create({
        data: {
        title: 'Прошедший джазовый вечер',
        description: 'Уже состоялось',
        startsAt: new Date(now - 3 * day),
        endsAt: new Date(now - 2 * day),
        price: 1200,
        ageRating: 12,
        city: 'Санкт-Петербург',
        status: EventStatus.published,
        ownerId: org1.id,
        venueId: venue1.id,
        categories: { connect: [{ id: music.id }] },
        },
    });
    }

main().finally(() => prisma.$disconnect());