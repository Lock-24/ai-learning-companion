import { handleHealthHttp, type ApiRequestLike, type ApiResponseLike } from '../server/httpHandlers.js';

export default function handler(req: ApiRequestLike, res: ApiResponseLike): void {
  handleHealthHttp(req, res);
}
