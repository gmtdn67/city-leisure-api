import { SetMetadata } from "@nestjs/common";

export enum Role {
    Moderator = 'moderator',
    Organizer = 'organizer'
}

export const ROLES_KEY = 'roles'
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);