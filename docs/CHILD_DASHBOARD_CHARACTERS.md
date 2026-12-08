# The child's page: game characters and grade level

**2026-12-08. A plan only: nothing is built.** Written by the builder (Claude) from the parent's
direct instruction, for the parent's decisions, AG's art and Codex's review.

## What the parent asked for (direct, 2026-12-08)

> For the child profiles, incorporate game characters in the background of the webpage. However
> start out with zero characters. Then as they progress, the characters for each game they've
> finished show up in the background. So the more they progress, the more characters and
> detailed their dashboard becomes. Have their grade level displayed in the upper left corner.

The parent also said the new look of the interface "looks good" (stylesheet of commit `b7c6661`).

## What exists today, checked in the code

- **Grade level:** nothing stores a child's grade. A child has a name and secret pictures only.
  A lesson's standard carries a grade (the 2 in `MA.2.NSO.1.1`), but that is the lesson's grade,
  not the child's.
- **Finished games:** no game is connected to the application, so the server has no record of a
  game being finished. It does record each lesson's steps, checks and mastery.
- **Characters:** AG's character art is in `assets/` at review stage. None of it is inside the
  site, and a theme kit reaches a child only after the parent approves it. The site's publish
  list and its 2,000,000-byte file limit apply to any picture added.

## Decisions needed from the parent

| # | Question | Builder's suggestion |
| --- | --- | --- |
| C1 | Where does the grade come from? | The parent sets it per child on the parent page (Kindergarten to grade 5, the scope the parent set on 2026-12-08, D22), and can change it. It is shown, never used to lock or unlock anything |
| C2 | Until games are connected, what makes a character appear? | Mastering the lesson that the game belongs to. When games are connected, "finished the game stage" (beating its boss, D17) can replace or join it. The alternative is to build nothing visible until games are connected |
| C3 | Which character belongs to which lesson or game? | AG proposes one character per game stage; the parent approves the art as with any theme kit |
| C4 | Does a character ever go away (for example if a lesson is withdrawn)? | No: once earned it stays |

## Deliverables (after the decisions)

1. **Grade:** one new field for a child's grade (a database upgrade, which the parent runs), a
   control on the parent page, and the grade shown in the upper left of the child's page.
2. **Earned characters:** the server tells the child's page which characters that child has
   earned, worked out from its own records; the browser cannot claim one.
3. **The background:** the child's home page starts plain and gains each earned character at a
   fixed place, behind the work panel, never covering text or buttons, and hidden from screen
   readers as decoration. Places are laid out for phone and laptop widths.
4. **Art:** approved character pictures copied into the site by a checked step (allowed type,
   size limit, origin recorded; nothing from Dream-scape, D8).
5. **Checks:** a new child sees no characters; each earned character appears after the event
   that earns it and stays after signing out and in; another child's characters never show;
   a missing or unapproved picture leaves a blank place, not an error; text contrast and button
   sizes still pass with every character showing; all existing suites pass.

## Limits

- I do not make the character art (AG does) and do not approve it (the parent does).
- With one lesson in the library today, a child can earn at most one character until more
  lessons and games exist.
- This waits behind the question repair, which the parent said must be done before moving on,
  unless the parent changes that order.
