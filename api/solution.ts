import { handleSolutionHttp, type ApiRequestLike, type ApiResponseLike } from '../server/httpHandlers.js';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike): Promise<void> {
  await handleSolutionHttp(req, res);
}
