# 11 Release pack

| Item | Value |
|---|---|
| Pull request | https://github.com/Qbone1124/meranti-demo/pull/17 |
| Preview | https://meranti-demo-git-claude-pro-356d1b-mrryo1124-gmailcoms-projects.vercel.app |
| Tested commit and CI | see 09 |
| Approval | CEO approved merge and Production on 2026-12-23 |

## Release gate

| Gate | State |
|---|---|
| All suites on the candidate | see 09 |
| CI on the pull request | see 09 |
| Preview deployed by Vercel | Ready |
| Preview opened and tested | Not from this environment, see 09 |
| Branch protection | `main` reports `protected: false`. Reading the protection settings is refused to this integration (403). Rulesets answer: "Upgrade to GitHub Pro or make this repository public" |
| CEO approval | given 2026-12-23 |

A check on `main` runs after the merge and does not stop it. Only a person's discipline does so today.

**For the administrator, after CEO approval:** choose a GitHub plan that allows protection on private repositories; then Settings, Branches, `main`: require a pull request, require the checks `test`, `browsers (firefox, firefox)`, `browsers (webkit, webkit)` and `browsers (chromium, msedge, msedge)`, and block force pushes. No setting was changed in this work.

**On approval:** merge with a merge commit, put date and commit in `docs/RELEASES.md`, check `/__build` for the commit and "MERANTI platform Ver 2.3", then update Notion. **Rollback:** promote the previous Vercel deployment (`8ea43ce`); saved demo sessions remain readable.

## Notion text, English (publish only after release)

**MERANTI platform Ver 2.3: Client-Ready Demo Completion**
- Six complete journeys: renewal, first application, supplier certificate renewal, supplier change, amendment, and nine certification schemes.
- New document review screen with source and MERANTI value side by side.
- MERANTI Assistant opens from the record you are working on and returns to it.
- Companies can keep their own suppliers, ingredients and products without MERANTI Connect.
- Each dashboard number opens exactly the records it counts.
- Fixed: a new company can open Applications right after registration.
- Synthetic data only. Government systems are simulated.

## Notion文案（日本語、リリース後に掲載）

**MERANTI platform Ver 2.3：顧客向けデモの完成**
- 更新、初回申請、サプライヤー証明書の更新、サプライヤーの変更、変更申請、9つの認証スキームを、最初から最後まで通して操作できます。
- 書類レビュー画面で、書類の値とMERANTIの値を並べて確認できます。
- MERANTI Assistantを作業中の記録から開き、元の場所に戻れます。
- MERANTI Connectを使わなくても、自社の仕入先、原材料、製品を登録できます。
- ダッシュボードの数字を押すと、数えた記録だけが表示されます。
- 登録直後の企業が申請一覧を開けない不具合を修正しました。
- 架空データのみを使用しています。政府システムは模擬です。
