export type RoleName = 'ADMIN' | 'USER';

export interface LoginDto {
  email: string;
  password: string;
}

export interface RoleDto {
  id: number;
  name: RoleName;
}

export interface UserResponseDto {
  id: string;
  email: string;
  fullName: string;
  role: RoleDto;
}

export interface MessageResponseDto {
  message: string;
}
