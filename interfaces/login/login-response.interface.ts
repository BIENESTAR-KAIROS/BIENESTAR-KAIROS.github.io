import type { IUser } from '../user/user.interface'

export interface AccessGrant {
  accessToken: string
  /** Unix seconds, matching the signed JWT. */
  expiresAt: number
}

export interface ILoginResponse extends AccessGrant {
  message: string
  user: IUser
}
