import { signIn } from "../actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto mt-24 max-w-sm px-4">
      <h1 className="font-serif text-2xl font-bold text-accent">दिव्य सेवा Admin</h1>
      <form action={signIn} className="card mt-6 space-y-4 p-6">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        {error && <p className="alert-error" role="alert">{error === "notadmin" ? "This account is not an admin." : "Wrong email or password."}</p>}
        <button className="btn btn-primary w-full">Sign in</button>
      </form>
    </main>
  );
}
