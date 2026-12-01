import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorators';
import { LoginDto, RefreshTokenDto, RegisterDto } from './dto/auth.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Регистрация пользователя и выдача JWT access token' })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно зарегистрирован',
    schema: {
      example: { accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
    },
  })
  @ApiResponse({ status: 400, description: 'Ошибка валидации входных данных' })
  @ApiResponse({ status: 409, description: 'Пользователь с таким email уже существует' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Вход по email и паролю' })
  @ApiResponse({
    status: 200,
    description: 'Успешный вход, выдан JWT access token',
    schema: {
      example: { accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
    },
  })
  @ApiResponse({ status: 401, description: 'Неверный email или пароль' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Обновление пары токенов по refreshToken (ротация)' })
  @ApiResponse({ status: 200, description: 'Новая пара accessToken и refreshToken' })
  @ApiResponse({ status: 401, description: 'Просроченный или невалидный refreshToken' })
  @ApiResponse({ status: 403, description: 'Токен уже использован или отозван' })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Выход из системы и отзыв refreshToken в БД' })
  logout(@CurrentUser() user: JwtUser) {
    return this.authService.logout(user.sub);
  }
  
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить профиль текущего авторизованного пользователя' })
  @ApiResponse({
    status: 200,
    description: 'Данные из JWT payload',
    schema: {
      example: { sub: 1, email: 'org@city.local', role: 'organizer' },
    },
  })
  @ApiResponse({ status: 401, description: 'Токен отсутствует или просрочен' })
  getMe(@CurrentUser() user: JwtUser) {
    return user;
  }
}
