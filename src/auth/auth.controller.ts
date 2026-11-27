import { Body, Controller, Post, Request, Get, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { Public } from './decorators/public.decorators';
import { AuthDto } from './dto/auth.dto';
import { Role, Roles } from './decorators/roles.decorators';
import { ConfigService } from '@nestjs/config';

@Controller('auth')
export class AuthController {
    constructor(
        private authService: AuthService,
        private jwtService: JwtService,
        private config: ConfigService
    ) {}

    @Public()
    @Post('register')
    register(@Body() dto: AuthDto) {
        return this.authService.register(dto)
    }

    @Public()
    @Post('login')
    signIn(@Body() dto: AuthDto) {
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
