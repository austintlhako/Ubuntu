import { IsNotEmpty, IsString } from 'class-validator';

export class ConfirmDeliveryDto {
  @IsString()
  @IsNotEmpty()
  qr_token!: string;
}
