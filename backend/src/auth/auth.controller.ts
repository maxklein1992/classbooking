import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService, TokenPair } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import {
  assertCsrf,
  clearAuthCookies,
  generateCsrfToken,
  getRefreshCookie,
  setAuthCookies,
} from './auth.cookies';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Strak gelimiteerd: beschermt de dure bcrypt-hash tegen floods en
  // brute-force. Max 5 pogingen per minuut per IP; daarboven volgt HTTP 429.
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @Post('register')
  @ApiOperation({ summary: 'Register a new account' })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.issue(await this.authService.register(dto), res);
  }

  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Log in; sets the refresh-token cookie' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.issue(await this.authService.login(dto), res);
  }

  // Wisselt de refresh-token (uit de HttpOnly-cookie) in voor een nieuw
  // token-paar (rotatie). CSRF-beschermd via de double-submit header.
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate the refresh-token cookie, get a new access token' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    assertCsrf(req);
    const pair = await this.authService.refresh(getRefreshCookie(req));
    return this.issue(pair, res);
  }

  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Revoke the current refresh-token family' })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    assertCsrf(req);
    await this.authService.logout(getRefreshCookie(req));
    clearAuthCookies(res);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the current authenticated user' })
  me(@CurrentUser('id') userId: string) {
    return this.authService.me(userId);
  }

  // Zet de refresh-token in een HttpOnly-cookie + een csrf-cookie, en geeft
  // alleen de access-token + user terug in de body (nooit de refresh-token).
  private issue(pair: TokenPair, res: Response) {
    const csrfToken = generateCsrfToken();
    setAuthCookies(res, pair.refreshToken, csrfToken);
    return { accessToken: pair.accessToken, user: pair.user };
  }
}
