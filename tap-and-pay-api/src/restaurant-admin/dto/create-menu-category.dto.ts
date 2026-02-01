import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString } from 'class-validator';

export class CreateMenuCategoryDto {
  @ApiProperty({ example: 'Burgers' })
  @IsString()
  title: string;

  @ApiProperty({ example: 0, required: false })
  @IsOptional()
  @IsInt()
  position?: number;

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @IsInt()
  parentId?: number;
}
