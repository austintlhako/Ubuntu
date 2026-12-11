import { IsUUID } from 'class-validator';

export class AssignRunnerDto {
  @IsUUID()
  runner_id!: string;
}
