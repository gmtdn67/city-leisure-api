import { Body, Controller, Post, Request, Get, UnauthorizedException, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { Public } from './decorators/public.decorators';
import { AuthDto } from './dto/auth.dto';
import { Role, Roles } from './decorators/roles.decorators';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

@Controller('auth')
export class AuthController {
    constructor(
        private authService: AuthService,
        private jwtService: JwtService,
        private config: ConfigService
    ) {}

    @Public()
    @Post('register')
    @ApiOperation({ summary: 'Регистрация пользователя (organizer / moderator)' })
    @ApiResponse({ status: 201, description: 'JWT access token выдан' })
    @ApiResponse({ status: 409, description: 'Email уже занят' })
    register(@Body() dto: AuthDto) {
        return this.authService.register(dto)
    }

    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Вход и получение JWT access token' })
    @ApiResponse({ status: 200, description: 'Успешный вход' })
    @ApiResponse({ status: 401, description: 'Неверные учётные данные' })
    login(@Body() dto: AuthDto) {
        return this.authService.login(dto)
    }

    @Public()
    @Post('refresh')
    async refresh(@Body('refreshToken') refreshToken: string) {
        if (!refreshToken) throw new UnauthorizedException();
        try {
            const payload = await this.jwtService.verifyAsync(refreshToken, {
                secret: this.config.get<string>('JWT_REFRESH_SECRET')
            })

            return this.authService.refreshTokens(payload.sub, refreshToken)
        } catch {
            throw new UnauthorizedException()
        }
    }

    @Post('logout') 
    logout(@Request() req) {
        return this.authService.logout(req.user.sub)
    }

    @Get('profile')
    getProfile(@Request() req) {
        return req.user;
    }

    @Roles(Role.Moderator)
    @Get('admin')
    adminOnly() {
        return { message: 'Добро пожаловать в панель администратора'}
    }
}
