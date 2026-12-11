import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

export class CreateDeliveryDto {
  @IsString()
  @IsNotEmpty()
  buyer_name!: string;

  @IsString()
  @IsNotEmpty()
  buyer_phone!: string;

  @IsString()
  @IsNotEmpty()
  delivery_address!: string;

  @IsString()
  @IsNotEmpty()
  suburb!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  city?: string;

  @IsString()
  @IsNotEmpty()
  package_description!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  price_zar!: number;
}
