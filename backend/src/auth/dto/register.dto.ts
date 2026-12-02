import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

export class RegisterDto {
  @ApiProperty({ example: 'user@demo.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Sterk-Wachtwoord1', minLength: 10 })
  @IsString()
  @MinLength(10)
  @MaxLength(72) // bcrypt negeert tekens voorbij 72 bytes
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message:
      'Wachtwoord moet minstens één kleine letter, één hoofdletter en één cijfer bevatten',
  })
  password: string;

  @ApiProperty({ example: 'Max' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ enum: Role, default: Role.USER })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({
    description:
      'Namen van teamleden (alleen relevant voor trainers). Optioneel.',
    example: ['Rui Tavares', 'Marta Nunes'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  teamMembers?: string[];
}
