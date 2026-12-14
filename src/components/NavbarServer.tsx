import { getSessionUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";

export async function NavbarServer() {
  const user = await getSessionUser();
  return <Navbar user={user} />;
}
