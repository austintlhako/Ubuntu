import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { DEMO_USER_EMAILS, type DemoRoleKey } from './auth.constants.js';
import { AuthService, type AuthResponse } from './auth.service.js';
import {
  CurrentUser,
  type AuthenticatedUser,
} from './decorators/current-user.decorator.js';
import { LoginDto, RegisterDto } from './dto/index.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto): Promise<AuthResponse> {
    return this.authService.loginWithCredentials(dto);
  }

  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(dto);
  }

  @Post('demo/:role')
  @HttpCode(HttpStatus.OK)
  async demoLogin(@Param('role') role: string): Promise<AuthResponse> {
    const normalizedRole = role.trim().toUpperCase() as DemoRoleKey;
    if (!(normalizedRole in DEMO_USER_EMAILS)) {
      throw new BadRequestException(
        `Invalid demo role "${role}". Expected SELLER, RUNNER_1, or RUNNER_2.`,
      );
    }

    return this.authService.quickLogin(normalizedRole);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getProfile(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
