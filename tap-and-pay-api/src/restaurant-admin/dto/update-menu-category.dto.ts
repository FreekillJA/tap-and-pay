import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateMenuCategoryDto {
  @ApiProperty({ required: false, example: 'Burgers' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ required: false, example: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  position?: number;

  @ApiProperty({ required: false, example: null })
  @IsOptional()
  parentId?: number | null;
}
