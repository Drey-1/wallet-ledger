import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ValidateUserDto } from './dto/validate-user.dto.js';
import { AuthGuard } from './auth.guard.js';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('auth/register')
  async register(@Body() dto: CreateUserDto) {
    const { email, password } = dto;
    return await this.authService.createUser(email, password);
  }

  @Post('auth/login')
  @HttpCode(200)
  async login(@Body() dto: ValidateUserDto) {
    const { email, password } = dto;
    return await this.authService.validateUser(email, password);
  }

  @Get('auth/me')
  @UseGuards(AuthGuard)
  async me(@Req() request: { userId: string }) {
    return await this.authService.me(request.userId);
  }
}
