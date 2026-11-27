import { ApiProperty } from "@nestjs/swagger"
import { IsNotEmpty, IsString } from "class-validator"

export class CreateVenueDto {
    @ApiProperty({ example: 'Клуб "Соль"'})
    @IsString()
    @IsNotEmpty()
    name: string

    @ApiProperty({ example: 'ул. Профсоюзная, д.66'})
    @IsString()
    @IsNotEmpty()
    address: string

    @ApiProperty({ example: 'г. Казань'})
    @IsString()
    @IsNotEmpty()
    city: string
}