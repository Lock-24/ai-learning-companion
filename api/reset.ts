import { handleResetHttp, type ApiRequestLike, type ApiResponseLike } from '../server/httpHandlers';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike): Promise<void> {
  await handleResetHttp(req, res);
}
