# 060 · The install step can't be missed

From a real first setup (Manuel, 2026-12-17): the app was created and its three values were set, but the app was never installed on the repository. On the first-run screen (054) that step was the first of three, a plain link above three large boxes with copy buttons. The screen is shown once, and afterwards the sign-in page said "You don't have access to this CMS. Ask whoever runs the site", to the person who runs the site.

## Decisions (2026-12-17)

- **Values first, install as the button** (Manuel, from two designs): the values come first because they can't be seen again. Installing the app is step 2 and the only button on the screen, **Install the app on GitHub**. It opens in a new tab, so the values stay on screen, and its hint says what happens without it: nobody can sign in, not even you.
- **Secret or not**: each value says **Secret** or **Not secret** next to its name (`GITHUB_CLIENT_ID` is not), because hosts ask.
- **One host per line**: Netlify's path and Vercel's path each have their own line. The note that the values are shown once sits with them instead of at the bottom.
- **The sign-in page says what is wrong**: when GitHub gives the person no role, Bark asks GitHub where the app is installed for them (`GET /user/installations` and its repositories). If the repository isn't among them:
  - the person is the repository's owner: the app is certainly missing, and the page says so;
  - anyone else: GitHub looks the same whether the app is missing or the account has no access, so the page names both.
  Both link to installing the app. With the app installed, the message is "You don't have access", as before.
- **The link without storing anything**: Bark doesn't know the app's address at sign-in. It looks for the app under the name it gave it (`GET /apps/<slug>`, public) and uses it only if the client ID matches. If the app was renamed, the page links to the owner's GitHub Apps instead.

## Requirements

- FR-6001 After the app is created, the screen shows the three values first, then the install step with the button **Install the app on GitHub** that opens in a new tab, then the redeploy step.
- FR-6002 Each value is marked **Secret** or **Not secret**, and the mark is the input's description.
- FR-6003 Netlify's and Vercel's paths are on separate lines.
- FR-6004 Someone GitHub gives no role, when the app isn't installed on the repository as far as they can see: the repository's owner is told the app isn't installed; anyone else that it may not be. Both get the link to install it.
- FR-6005 With the app installed, too little access is "You don't have access", as before. When GitHub can't be asked, the same.
- FR-6006 In English, German and Spanish.

## Tests

`features/first-run.feature` (@F054: the marks, the order, the new tab, the warning) and `features/auth.feature` (@F060: the owner, someone else, and too little access with the app installed).
