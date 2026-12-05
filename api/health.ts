import { handleHealthHttp, type ApiRequestLike, type ApiResponseLike } from '../server/httpHandlers';

export default function handler(req: ApiRequestLike, res: ApiResponseLike): void {
  handleHealthHttp(req, res);
}
