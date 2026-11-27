import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from "@prisma/client"

export class RegisterDto {
    @ApiProperty( { example: 'org@city.local'})
    @IsEmail()
    email: string;

    @ApiProperty({ example: 'secret123', minLength: 6 })
    @IsString()
    @MinLength(6)
    password: string;

    @ApiProperty({ enum: Role, default: Role.organizer, required: false })
    @IsOptional()
    @IsEnum(Role)
    role?: Role;
}

export class LoginDto {
  @ApiProperty({ example: 'org@city.local' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  password: string;
}