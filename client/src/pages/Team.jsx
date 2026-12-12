import { getTeam, logOut } from '../api/api.js';
import Members from '../components/Members.jsx';
import Page from '../components/Page.jsx';
import PasswordForm from '../components/PasswordForm.jsx';
import { AsyncView } from '../components/StateViews.jsx';
import TeamKeys from '../components/TeamKeys.jsx';
import { setAccount, useAccount } from '../hooks/useAccount.js';
import { useAsync } from '../hooks/useAsync.js';

function You({ user }) {
  const leave = () => {
    logOut();
    setAccount(null);
  };
  return (
    <section className="card-body">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg">{user.name}</h2>
          <p className="text-soft text-[0.8125rem]">{user.email}</p>
        </div>
        <button type="button" onClick={leave} className="btn">
          Log out
        </button>
      </div>
    </section>
  );
}

export default function Team() {
  const user = useAccount();
  const state = useAsync(getTeam, []);
  const isOwner = user.role === 'owner';
  return (
    <Page trail={[[user.workspace.name]]}>
      <div className="grid gap-2.5 @3xl:grid-cols-2">
        <div className="flex flex-col gap-2.5">
          <You user={user} />
          <AsyncView state={state}>
            {(team) => (
              <Members
                members={team.members}
                isOwner={isOwner}
                onChange={state.reload}
              />
            )}
          </AsyncView>
          <PasswordForm title="Change your password" />
        </div>
        {isOwner && (
          <AsyncView state={state}>
            {(team) => <TeamKeys workspace={team.workspace} />}
          </AsyncView>
        )}
      </div>
    </Page>
  );
}
