import { handle } from "../../../../office/server";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };
const run = async (req: Request, { params }: Context) => handle(req, (await params).path.join("/"));
export { run as GET, run as POST };
