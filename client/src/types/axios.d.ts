import 'axios';

declare module 'axios' {
  export interface AxiosRequestConfig {
    /** Cache successful GET responses for this many milliseconds. */
    cacheTtl?: number;
  }
}
