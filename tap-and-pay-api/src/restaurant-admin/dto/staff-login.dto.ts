import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class StaffLoginDto {
  @ApiProperty({ example: "1" })
  @IsString()
  restaurantId!: string;

  @ApiProperty({ example: "1234" })
  @IsString()
  @MinLength(4)
  pin!: string;
}
