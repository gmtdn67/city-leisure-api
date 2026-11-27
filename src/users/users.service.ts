import { Injectable } from '@nestjs/common';
import { Role } from 'src/auth/decorators/roles.decorators';

export interface User {
    id: number,
    email: string,
    passwdHash: string,
    role: Role,
    refreshTokenHash?: string | null
}
@Injectable()
export class UsersService {
    private users: User[] = []
    private idCounter = 1

  async create(email: string, passwdHash: string, role = Role.Organizer): Promise<User> {
    const user: User = {
      id: this.idCounter++,
      email,
      passwdHash,
      role,
    };
    this.users.push(user);
    return user;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    return this.users.find((u) => u.email === email);
  }

  async findById(id: number): Promise<User | undefined> {
    return this.users.find((u) => u.id === id);
  }

  async updateRefreshToken(userId: number, refreshTokenHash: string | null) {
    const user = await this.findById(userId);
    if (user) {
      user.refreshTokenHash = refreshTokenHash;
    }
  }
}