import { Plug, Waypoints } from "lucide-react";
import type { OAuthInfo, UseCase } from "@/lib/guide-schema";
import { highlight } from "@/lib/highlight";
import { buildOAuthSnippets } from "@/lib/oauth-snippets";
import { buildSnippets, type SnippetStep } from "@/lib/snippets";
import { CodeTabs, type CodeVariant } from "./CodeTabs";

async function render(steps: SnippetStep[]) {
  return Promise.all(
    steps.map(async (s) => ({
      ...s,
      variants: await Promise.all(
        s.variants.map(async (v): Promise<CodeVariant> => ({ id: v.id, label: v.label, file: v.file, code: v.code, html: await highlight(v.code, v.lang) })),
      ),
    })),
  );
}

function Steps({ steps }: { steps: Awaited<ReturnType<typeof render>> }) {
  return (
    <ol className="code-steps">
      {steps.map((s) => (
        <li key={s.id} className="code-step">
          <div className="code-step-body">
            <h4>{s.title}</h4>
            <p>{s.text}</p>
            <CodeTabs
              variants={s.variants}
              note={
                s.source ? (
                  <>
                    From the docs: <a href={s.source}>{s.sourceLabel ?? s.source.replace(/^https:\/\//, "")}</a>
                    {s.note ? <>. {s.note}</> : null}
                  </>
                ) : (
                  s.note
                )
              }
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * Docs-style code in TypeScript, Python and cURL. Provider first: the raw OAuth 2.0 flow against the
 * provider's own endpoints. Then the same connection through Composio, for teams that use it.
 */
export async function CodeSection({
  appName,
  toolkit,
  oauth,
  useCase,
}: {
  appName: string;
  toolkit: string | null;
  oauth?: OAuthInfo;
  useCase: UseCase;
}) {
  const envPrefix = (toolkit ?? appName).toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "");
  const raw = oauth ? await render(buildOAuthSnippets({ appName, envPrefix, oauth, useCase })) : [];
  const viaComposio = toolkit ? await render(buildSnippets({ appName, toolkit, useCase })) : [];
  return (
    <>
      {raw.length > 0 && (
        <div className="code-group">
          <h3 className="sub-h">
            <Waypoints size={18} strokeWidth={1.75} aria-hidden="true" />
            Run the OAuth flow yourself
          </h3>
          <p className="lede">
            The standard authorization-code flow against {appName}&rsquo;s own endpoints. No platform in between: your server holds
            the client secret and the tokens.
          </p>
          <Steps steps={raw} />
          {oauth && oauth.notes.length > 0 && (
            <ul className="list-plain code-notes">
              {oauth.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {viaComposio.length > 0 && (
        <div className="code-group">
          <h3 className="sub-h">
            <Plug size={18} strokeWidth={1.75} aria-hidden="true" />
            {raw.length ? "Or let Composio run it" : "Connect it through Composio"}
          </h3>
          <p className="lede">
            Composio stores the tokens, refreshes them and exposes {appName}&rsquo;s API as tools for your agent. You still bring
            the same {appName} OAuth app; these are the calls your backend makes.
          </p>
          <Steps steps={viaComposio} />
        </div>
      )}
    </>
  );
}
