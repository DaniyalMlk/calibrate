# calibrate

An adaptive testing engine built on item response theory.

A fixed-length quiz spends most of its questions telling you what it already
knows: easy items are wasted on strong candidates, hard ones on weak candidates.
An adaptive test picks each next question to maximise what it learns from the
answer, and stops when the estimate is precise enough. `calibrate` implements
that loop — the response models, the ability estimators, the item-selection
policies and the stopping rules — as a dependency-free TypeScript library.

**[daniyalmlk.github.io/calibrate](https://daniyalmlk.github.io/calibrate/)** —
the front page, with the adaptive test running on it. Not a recording: the
session imports the engine from the same compiled source the package ships, so
what it believes about you is what the library believes. Every figure on that
page comes from the same gate as the table below.

## Status

Phases 1 to 24 of [ROADMAP.md](ROADMAP.md) are complete, bar the publish itself.
An adaptive test runs end to end — `npm run demo` administers one against a
synthetic bank and prints the transcript — `npm run study` compares selection
policies over a simulated population, `npm run fit` estimates item parameters
from a matrix of responses, and `npm run web` serves a browser interface that
runs a session live and draws the posterior, the response curves, the
information curves and the bank's coverage as it goes.

Items may be scored in two categories or in many. The graded response, partial
credit and generalized partial credit models sit alongside the dichotomous ones,
and a single bank can hold both: `npm run mixed` runs an adaptive session over
one, and the browser interface administers a mixed bank too — a rubric item is
answered at any of its levels, and the transcript reports the points awarded
rather than a right/wrong verdict. Two calibrations of the same anchor can be
put on a single metric — `npm run link` shows the four linking methods side by
side.

Item parameters can be estimated two ways. Joint estimation is fast and
intuitive, and has a structural bias that no amount of data removes; marginal
maximum likelihood integrates the ability out instead and does not.
`npm run mml` runs both on the same responses and shows where they part company,
then reports what the calibrated form does: the conversion from each total score
to an ability and its standard error, the totals the population will produce, and
the share of the spread in ability the form recovers.

A response pattern can be scanned too, rather than only an item: `npm run
misfit` plants candidates who guessed, who were careless, or who knew part of
the form in advance, and scores the person-fit statistic against that key.

A bank can also be scanned for items that behave differently for two groups of
equally able candidates. `npm run dif` runs the Mantel-Haenszel family over a
simulated two-group administration, purifies the matching criterion and prints
what it found beside what was actually planted — then runs the same data through
logistic regression and Raju's area measures, which do not pool and can tell a
uniformly harder item from one whose response curves cross.

## What is checked, and against what

An ability estimate is a number someone is asked to believe about a person, so
the question that matters about this engine is how much of it was checked and
against what. Here is what was measured. Every figure is produced by
`npm run evidence`, which runs in CI and exits non-zero if any of them moves:

| Check | Result |
| --- | --- |
| Peak information of a 2PL item against the closed form `(D a)^2 / 4`, on both metrics | 0, over 1,482 parameter sets |
| A two-category graded item against the 2PL, and two-category partial credit against Rasch | 0, over 33,048 evaluations |
| Category probabilities summing to one, graded and partial credit | below 1e-14, over 405 evaluations |
| The total-score distribution by recursion against enumerating every pattern | below 1e-14, over 32,768 patterns at 7 abilities |
| Two patterns with the same total score, scored under Rasch and under the 2PL | the same ability over all 1,024 patterns, to the root-finder's tolerance and no further: below 1e-7 at its default of 1e-8, below 1e-14 when that is tightened to 1e-14. Under the 2PL the same comparison spans 2.31 logits |
| Four linking methods recovering a transformation applied on purpose (A 1.35, B -0.42) | below 1e-14, in both coefficients, 30 common items |
| The same four methods on an anchor calibrated once on each metric, where the transformation is the identity | below 1e-14, in both coefficients, 30 common items |
| Raju's signed and unsigned areas in closed form against quadrature | below 1e-11, over 9 item pairs, crossing and not, on one metric and across two |
| The chi-square upper tail at published critical values, 1 to 10 degrees of freedom | below 1e-14, over 7 points from 0.001 to 0.05 |
| Joint estimation's scale inflation on a 10-item test, against the closed form `L / (L - 1)` | 1.1123 measured against 1.1111 predicted; the marginal estimator reads 0.9968 |
| Joint estimation's scale inflation on a 20-item test, against the closed form `L / (L - 1)` | 1.0495 measured against 1.0526 predicted; the marginal estimator reads 0.9933 |
| The person-fit statistic on a 40-item form, at a known ability and an estimated one | standard deviation 0.99 when the ability is known, 0.91 when it is estimated from the same responses, and 1.00 once corrected; over 2,999 model-conforming candidates |
| Items never reached scored as wrong, against marking and dropping them, on a speeded 20-item test where 4 in 10 candidates stop in the last 6 | the last item 0.69 to 0.75 logits too hard scored as wrong; within 0.06 of the complete data once dropped, with no sign to it; over 5 seeds of 2,000 candidates |

Two things about how those rows are written.

**An identity says zero, not "small".** The peak of a 2PL item's information is
`a^2 / 4` by construction, and a two-category graded item *is* the 2PL — the
polytomous code path reduces to the same arithmetic — so the difference is
exactly zero and the row says so. Publishing a tolerance there would accept a
real divergence appearing in the fifteenth digit. This README used to claim the
two-category reduction agreed "to fourteen digits"; it agrees to all of them.

**A residue publishes a bound, not its digits.** The last digits of a
floating-point residue are not portable — a different interpreter or a
different order of summation changes them — so a table quoting them would be
wrong somewhere without anything being broken. The bounds were chosen by
measuring what they refuse rather than by picking a comfortable number:
slipping one item's difficulty by 1e-9 moves the Raju row a hundred times past
its bound, and slipping a chi-square statistic by 1e-12 moves that row past its
own.

The sufficiency row is worth reading twice. Under the Rasch model two
candidates with the same total score have the same likelihood and therefore the
same ability estimate, exactly — so what is left over is the root-finder's
stopping rule rather than anything about the model. Tightening that tolerance
from 1e-8 to 1e-14 drops the disagreement by six orders of magnitude along with
it, which is how you can tell the residue is the solver and not the
mathematics; a single figure under a bound could not distinguish the two. Under
the 2PL the same comparison spans 2.31 logits, because there the total score is
genuinely not sufficient — which items were answered correctly carries
information the total throws away.

The last two rows are a measurement against a number known in advance. Joint
maximum likelihood estimates a parameter for every candidate alongside every
item, and the candidates keep arriving as the sample grows, so its bias does
not vanish with more data: for the Rasch model the leading term stretches the
difficulty scale by `L / (L - 1)`. On a ten-item test that predicts 1.1111 and
the measured inflation is 1.1123, over 2,000 respondents and five seeds. The
marginal estimator integrates ability out instead of estimating it, has no such
term, and reads 0.9968.

## Known gaps

What an engine does not do is harder to find out than what it does, and reading
the tests will not tell you: a suite says nothing about the cases nobody wrote.
So here is the list, and `test/known-gaps.test.ts` pairs every line of it with a
check that the thing is still missing. Building one of these breaks that test,
which is the only way a list like this stays true — the alternative is a list of
things that used to be absent, read as current.

- **Calibration fits the Rasch model and the 2PL, and nothing else.** The
  scoring side carries the 3PL and the 4PL, so a guessing floor can be written
  down, scored, linked and checked for fit; what it cannot be is estimated. A
  bank of multiple-choice items where low-ability candidates guess correctly
  about a fifth of the time is therefore calibrated as though they did not, and
  the difficulty of the hardest items absorbs the difference.
- **Only dichotomous responses can be calibrated.** The polytomous half of the
  engine scores rubrics, computes their information, selects on it, links it and
  tests it for differential functioning, but no estimator here returns a
  threshold and the response matrix accepts 0, 1 or missing. A mixed-format
  bank has to arrive with its rubric parameters already estimated elsewhere.
- **No prior on an item parameter.** Ability has a prior and three estimators
  that use it. An item parameter has bounds instead, which are hard clamps: an
  item answered correctly by everyone does not get a shrunk difficulty, it gets
  the edge of the interval and a flag. That is the honest reading of a sample
  that contains no information, and it is not the same as the mild
  regularisation most calibration programmes apply by default.
- **One latent dimension.** Every ability is a single number, so a test
  measuring two correlated things reports their blend and cannot say what the
  blend is. Nothing here will tell you that a bank is multidimensional either:
  the fit statistics answer whether an item behaves like the others, not whether
  the others share one trait.
- **Responses are conditionally independent.** Items sharing a reading passage
  violate that, and the violation inflates reliability rather than announcing
  itself — a twelve-item passage behaves like rather fewer than twelve items,
  while the standard error reported here assumes twelve. Nothing models a
  testlet and nothing measures residual dependence.
- **An omission is either a failure or nothing.** A blank the candidate
  reached can be dropped or scored as incorrect, and those are the only two
  readings. Nothing scores it fractionally, at the chance of guessing it, and
  nothing models the propensity to omit alongside ability, so when candidates
  leave blank some of the items they would have passed as well as the ones they
  would have failed, both readings are wrong in opposite directions and the
  choice is only of which error to keep.
- **No sampling error on a linking coefficient.** Four linking methods return a
  transform, the objective at the solution and whether it converged. None
  returns a standard error, so two banks linked on eight common items and two
  linked on eighty produce coefficients that look equally firm, and there is no
  bootstrap or jackknife here to separate them.
- **No equating between forms.** `conversionTable` maps a raw score to an
  ability on one form, and linking puts two calibrations on one metric. What is
  missing is the step between: nothing maps a raw score on one form to the raw
  score on another, so a programme reporting on the raw scale has to do its own
  equating.
- **Content balance runs on one classification at a time.** A blueprint is a map
  from one domain label to a proportion, and selection restricts to the domain
  furthest behind. A form that must satisfy domain and cognitive level at once,
  or keep two items that give each other away out of the same test, cannot be
  described — those are simultaneous constraints and want a shadow test, which
  is a different algorithm rather than a setting.
- **The test is adaptive item by item; there is no multistage design.** Every
  item is chosen after the one before it, which is the most efficient thing to
  do and the hardest to review: nobody can read a form that does not exist until
  it is taken. The pre-assembled panels and routing rules that make a test
  reviewable are out of scope.
- **Nothing is timed.** No response carries a duration, so a candidate who
  answered the last ten items in forty seconds looks exactly like one who
  thought about them. Speededness is read from where candidates stopped and
  never from how fast they went, so a test that hurried everyone without
  stopping anyone reads as unspeeded. Time limits and the response-time half of
  aberrance detection need that field too, and the aberrance checks here work
  on the response pattern alone.

## Installing

**It is not on the registry yet**, so `npm install calibrate-irt` does not
work today. Install it from this repository instead, which builds it on the way
in:

```bash
npm install github:DaniyalMlk/calibrate
```

Once it is published the line becomes `npm install calibrate-irt`. The package
is `calibrate-irt`; `calibrate` on the registry is an unrelated project. The
import name follows the package, and the command line is installed under both
names:

```bash
npx calibrate-irt demo      # or `calibrate demo`, once installed
calibrate <command> --help  # the options of one command, not all nine
```

It has no runtime dependencies, ships its own type declarations, and needs
Node 20.19 or newer.

## Working on it

```bash
npm install
npm test          # vitest
npm run typecheck # tsc --noEmit, library and web interface, including tests
npm run build     # emits dist/ with declarations

npm run demo      # one adaptive session, with its transcript
npm run mixed     # an adaptive session over a bank mixing both item formats
npm run study     # selection policies compared over a simulated population
npm run recover   # how well each estimator recovers a known ability
npm run fit       # item parameters calibrated from a matrix of responses
npm run mml       # the same, by marginal maximum likelihood, then the form's score report
npm run link      # two calibrations of one anchor put on a single metric
npm run dif       # a two-group form scanned for differential item functioning
npm run misfit    # a sitting scanned for candidates whose pattern does not fit
npm run evidence  # recompute every figure in the table above
npm run web       # the browser interface, on http://localhost:5173/web/
```

## What is here today

```ts
import {
  itemInformation,
  makeItem,
  probabilityCorrect,
  standardError,
  testInformation,
  threePL,
  twoPL,
} from 'calibrate-irt';

const item = twoPL(1.5, 0.5); // discrimination 1.5, difficulty 0.5
probabilityCorrect(item, 1.0); // 0.6792 — a candidate one logit up
itemInformation(item, 0.5); // 0.5625 — a^2 / 4, the peak of this item

const bank = [
  makeItem('arrays-1', twoPL(1.2, -1)),
  makeItem('graphs-4', threePL(1.4, 1.0, 0.25)), // multiple choice, four options
];
standardError(testInformation(bank, 0)); // how precise the estimate would be
```

### Item models

All four dichotomous models share one parameterisation, the four-parameter
logistic:

```
P(theta) = c + (d - c) / (1 + exp(-D * a * (theta - b)))
```

- `a` — discrimination, the slope at the inflection point
- `b` — difficulty, the ability at which the curve reaches its midpoint
- `c` — lower asymptote: what a candidate who knows nothing scores by guessing
- `d` — upper asymptote: one minus the probability that an expert slips
- `D` — the metric scaling, 1 for the logistic metric and 1.702 for the normal one

The Rasch/1PL, 2PL and 3PL are this same curve with parameters pinned, so
`rasch`, `onePL`, `twoPL`, `threePL` and `fourPL` all return the same shape and
the engine never branches on model type.

### Items scored in more than two categories

Not every item is right or wrong. An essay marked against a four-level rubric, a
Likert item, a multi-step task where reaching step three is worth more than
reaching step one — all of these carry information in *how far* the response got,
and scoring them 0/1 throws most of it away.

Three polytomous models cover those formats. An item with `m` thresholds scores
into `m + 1` ordered categories, `0..m`:

```ts
import {
  categoryProbabilities,
  expectedCategoryScore,
  generalizedPartialCredit,
  graded,
  partialCredit,
  polytomousInformation,
} from 'calibrate-irt';

const essay = graded(1.2, [-1.5, -0.2, 0.9]); // four rubric levels
categoryProbabilities(essay, 0.4); // [0.093, 0.235, 0.318, 0.354] — sums to one
expectedCategoryScore(essay, 0.4); // 1.934 out of 3
polytomousInformation(essay, 0.4); // 0.437
```

- `graded(a, thresholds)` — Samejima's graded response model. Thresholds are
  *cumulative* boundaries: `thresholds[k - 1]` is the ability at which reaching
  category `k` or higher becomes more likely than not. Use it when the rubric
  levels are ordered bands of one underlying quality.
- `partialCredit(thresholds)` — Masters' partial credit model, discrimination
  fixed at 1. Thresholds are *adjacent steps*: the ability at which categories
  `k - 1` and `k` are equally likely. Use it when the task is solved in sequence
  and each step is its own hurdle.
- `generalizedPartialCredit(a, thresholds)` — Muraki's version of the same, with
  a free discrimination per item.

The distinction changes whether thresholds must be ordered. Under the graded
model they must: unordered cumulative boundaries imply a negative category
probability, which is arithmetic rather than a modelling choice, so it is
rejected at construction. Under the partial credit models a reversal is
meaningful — it says the category is never the single most likely outcome at any
ability, which is a real finding about a narrow rubric band — so it is allowed
through.

Both families reduce to the dichotomous models when given a single threshold: a
two-category graded item *is* the 2PL, and a two-category partial credit item
*is* the Rasch model. Not approximately — the polytomous path reduces to the
same arithmetic, so the two agree to the last bit, over every parameter set
[the evidence gate](#what-is-checked-and-against-what) sweeps. The test suite
checks this against `models/response.ts` rather than against a second copy of
the formula.

### Forms that mix both

A real test form usually mixes formats: forty multiple-choice items and two
extended responses. The mixed layer defines information, expected score and the
test characteristic curve once for items of either kind.

```ts
import {
  formatCounts,
  makeItem,
  makePolytomousItem,
  maximumTestScore,
  testCharacteristicCurve,
  testInformationOf,
  twoPL,
} from 'calibrate-irt';

const form = [
  makeItem('mc-1', twoPL(1.4, 0.2)),
  makeItem('mc-2', twoPL(1.1, -0.3)),
  makePolytomousItem('essay-1', graded(1.2, [-1.5, -0.2, 0.9])),
];

formatCounts(form); // { dichotomous: 2, polytomous: 1, maximumScore: 5 }
testInformationOf(form, 0); // 1.219 — information from the whole form
testCharacteristicCurve(form, 0); // 2.684 — expected total score at that ability
maximumTestScore(form); // 5
```

The two formats are told apart by the shape of their parameters — a difficulty
versus a threshold vector — rather than by a tag, so an item cannot be built
with a label that contradicts its own parameters. A dichotomous item is handled
as the two-category case throughout: its category distribution is `[1 - P, P]`
and its expected score is `P`.

The test characteristic curve is the bridge between the ability metric and a
reported raw score. It rises monotonically to `maximumTestScore` — though not
necessarily from zero, since a 3PL item on the form contributes its lower
asymptote at any ability.

### Estimating ability

```ts
import { createRng, estimateMle, makeItem, simulateResponses, twoPL } from 'calibrate-irt';

const bank = [-2, -1, 0, 1, 2].map((b, i) => makeItem(`i-${i}`, twoPL(1.2, b)));
const responses = simulateResponses(bank, 0.8, createRng(42));

const estimate = estimateMle(responses);
// { theta, standardError, method: 'mle', converged, boundary, iterations }
```

`boundary` is the field that matters. An all-correct or all-incorrect pattern
has a log-likelihood that is monotone in ability, so it has no finite maximiser
— the honest answer is "at least this high", not a number. The estimator returns
`boundary: 'upper'` or `'lower'` with `converged: false` and puts the edge of the
search window in `theta`, so a caller who wants a usable number has one but is
never told a bound is an estimate.

### Which estimator to use

Four are implemented, and the differences between them matter most exactly where
an adaptive test spends its early items: short patterns, extreme candidates.

| Estimator | Finite for all-correct? | Uses a prior | Where it fits |
|---|---|---|---|
| `estimateMle` | no | no | long tests, research |
| `estimateEap` | yes | yes | the opening items, where nothing else is defined |
| `estimateMap` | yes | yes | same, when the posterior mode is wanted instead of its mean |
| `estimateWle` | yes | no | reporting a final score |

```ts
import { estimateEap, estimateMap, estimateWle, normalPrior } from 'calibrate-irt';

estimateEap(responses); // posterior mean, with posteriorSd
estimateMap(responses, { prior: normalPrior(0, 1.2) }); // posterior mode
estimateWle(responses); // bias-corrected, no prior
```

Maximum likelihood is biased outward: on a short test its estimates in the tails
are systematically too extreme. EAP and MAP fix that by shrinking towards the
prior mean, at the cost of assuming the candidate was drawn from that prior —
which is hard to justify to the individual whose score it lowered. Warm's
weighted likelihood estimator removes the same first-order bias without a prior,
by weighting the likelihood so that its asymmetry cancels. For a single Rasch
item answered correctly it returns `b + ln 3`, where maximum likelihood returns
infinity and EAP returns something that depends on the prior you picked.

### Information

The Fisher information an item carries at a given ability is

```
I(theta) = [P'(theta)]^2 / (P(theta) * (1 - P(theta)))
```

which is what makes adaptive selection possible: it says how much a candidate's
answer to this item would tell you about *this* candidate. Test information is
the sum over administered items, and its reciprocal square root is the standard
error of the ability estimate.

### Choosing the next item

```ts
import {
  blueprint,
  contentBalanced,
  maximumInformationSelector,
  randomesque,
} from 'calibrate-irt';

const selector = contentBalanced(
  randomesque(maximumInformationSelector(), 5),
  blueprint({ arrays: 0.4, graphs: 0.3, dp: 0.3 }),
);

selector.select({ candidates, theta, responses, rng }); // Item | null
```

Policies share one interface and compose by wrapping, so the trade-off between
measurement precision and bank security is configuration rather than a rewrite.

- `maximumInformationSelector` — the textbook rule: the item that would tell you
  most about the ability you currently believe the candidate has.
- `kullbackLeiblerSelector` — integrates over a window around the current
  estimate instead of committing to a point. Early in a test the estimate could
  be off by a logit, and an item that separates the whole plausible interval is
  worth more than one that is razor-sharp at a number nobody believes yet.
- `randomesque` — pick uniformly among the top `k`.
- `sympsonHetter` — administer a selected item only with probability `K_i`,
  falling through to the next candidate on rejection.
- `contentBalanced` — restrict candidates to the domain furthest behind its
  blueprint target, then apply the base rule inside it.

Exposure control is not a nicety. An unconstrained maximum-information rule
administers the same handful of high-discrimination items to nearly every
candidate; those items leak, and a leaked bank is worth less than it cost to
build. `exposureRates` and `unusedFraction` are there so the effect of a policy
can be measured rather than asserted — in the test suite, `randomesque` is
verified to lower both the peak exposure rate and the fraction of the bank left
untouched.

### Running a test

```bash
npm run demo -- --theta 0.8 --target 0.3 --max 30
```

```
#   item                            b      a  score    theta      se  est
----------------------------------------------------------------------------
1   arrays-0114                 -0.31   1.50  right    0.283   0.937  eap
2   dynamic-programming-0233    -0.37   1.69  right    0.506   0.865  eap
...
9   graphs-0136                  1.44   1.75  wrong    1.697   0.646  wle
...
30  arrays-0069                  0.14   1.54  right    1.110   0.323  wle

Finished after 30 items: reached the 30-item ceiling
Estimate 1.110 (true 0.800, error +0.310, 0.96 standard errors)
```

The `est` column is worth watching: while every answer is correct there is no
finite likelihood estimate, so a Bayesian estimator carries the ability. At item
9 the candidate gets one wrong, the pattern becomes mixed, and the session
switches to the weighted likelihood estimator for the rest of the test.

In code:

```ts
import {
  AdaptiveSession,
  ItemPool,
  maximumInformationSelector,
  precisionTarget,
} from 'calibrate-irt';

const session = new AdaptiveSession({
  pool: new ItemPool(items),
  selector: maximumInformationSelector(),
  stopping: precisionTarget(0.3, { minimum: 5, maximum: 30 }),
  seed: 42,
});

while (session.status !== 'finished') {
  const item = session.nextItem();
  if (item === null) break;
  session.submit(await ask(item)); // 0 or 1
}

session.snapshot(); // theta, standardError, stopReason, full transcript
```

Stopping rules are composable values — `fixedLength`, `standardErrorBelow`,
`maximumItems`, `withMinimumLength`, `anyOf`, `allOf` — and `precisionTarget` is
the conventional combination of a floor, a target and a ceiling.

### Answering an item in more than two ways

Scoring is done in categories throughout: the log-likelihood, the score
function, the observed information and Warm's bias correction each sum over the
category actually scored rather than over a right/wrong flag. A dichotomous
response is the two-category case of that, not a separate path — selecting
category `u` from `[1 - P, P]` picks out exactly the term `u log P + (1 - u) log Q`
keeps — so every dichotomous result is unchanged.

```ts
import { estimateEap, estimateMle, estimateWle } from 'calibrate-irt';

const pattern = [
  { item: mc1, response: 1 },           // a binary item
  { item: mc2, response: 0 },
  { item: essay, category: 2 },         // 2 of 3 on the rubric
  { item: task, category: 1 },
];

estimateMle(pattern); // one likelihood, both formats
estimateWle(pattern);
estimateEap(pattern);
```

Boundedness is where the mixed case genuinely differs. A pattern has no finite
maximum likelihood estimate only when every item scored *its own* maximum, which
on a mixed form is not the same as "all correct": a candidate who answers every
multiple-choice item correctly and scores 2 of 3 on the essay has a perfectly
finite estimate, because the middle category says where on the scale they sit.
Comparing each response against its own item's maximum rather than against 1 is
the whole of the difference.

Selection widens the same way. Kullback-Leibler divergence sums over all
categories, so a four-category item separates two abilities through four
probability ratios instead of one. The two-term dichotomous form is the sum over
`[Q, P]`, so no dichotomous selection decision changes.

### Running a mixed-format test

```
$ npm run mixed -- --theta 0.6 --seed 4242

Bank: 300 items — 225 binary, 75 scored in more than two categories
Candidate: true ability 0.60
Stopping: standard error <= 0.3, between 5 and 25 items

#   item                          format    loc     a  score    theta      se  est
-------------------------------------------------------------------------------------
1   dynamic-programming-cr-0203    3 cat   0.59  2.08    0/2   -0.624   0.787  eap
2   arrays-cr-0075                 4 cat   0.40  2.43    1/3   -0.568   0.672  wle
3   arrays-cr-0231                 4 cat  -0.03  1.76    1/3   -0.576   0.565  wle
4   graphs-cr-0235                 4 cat  -0.55  1.96    3/3   -0.172   0.470  wle
5   graphs-cr-0139                 5 cat   1.03  1.71    1/4   -0.180   0.431  wle
...
13  dynamic-programming-cr-0107    4 cat   1.96  1.67    0/3    0.343   0.298  wle

Finished after 13 items (12 of them scored in more than two categories)
Raw score 20 of 41 points; the model expected 19.13 at this ability
Estimate 0.343 (true 0.600, error -0.257, 0.86 standard errors)
Standard error 0.298
Item maxima ranged from 1 to 4 points, so 13 items were worth 41 points.
```

Two things in that transcript are worth noticing. The selection policy reaches
for the rubric items first — 12 of 13 — because a four-category item carries
several times the information of a binary one at the same location, which is the
practical argument for mixing formats at all. And the test stopped after 13
items but 41 *points*: on a mixed form those are different numbers, and
conflating them is the usual way a mixed test gets misreported.

### Comparing policies

One session tells you nothing about a policy. `npm run study` runs a whole
simulated population through several of them against the same bank and the same
examinees, and prints what they cost each other:

```
policy                  items    bias    rmse      se   calib   cover      r   max_x  overlap  unused
-----------------------------------------------------------------------------------------------------
max-information          17.1  -0.021   0.430   0.411    0.95   0.965  0.927   1.000    0.389   0.643
kullback-leibler         17.1  -0.024   0.432   0.410    0.95   0.965  0.927   1.000    0.391   0.643
randomesque-5            18.1  -0.035   0.445   0.404    0.91   0.930  0.923   0.755    0.355   0.610
balanced+randomesque     20.1  -0.018   0.457   0.417    0.91   0.940  0.923   0.585    0.290   0.490
fixed-30                 30.0  -0.023   0.346   0.333    0.96   0.965  0.954   1.000    0.426   0.543
```

Two things fall out of that table. The adaptive policies reach a standard error
of 0.4 in about 17 items where the fixed form takes 30 — and the fixed form buys
its extra precision (RMSE 0.35 against 0.43) with those thirteen extra items,
not with anything cleverer. And exposure control is nearly free: content
balancing on top of randomesque cuts the peak exposure rate from 1.00 to 0.59
and the overlap between two candidates' tests from 0.39 to 0.29, for three extra
items and no measurable loss of precision.

The columns worth knowing:

- **calib** — the standard error the test reported, divided by the error it
  actually made. One is honest; below one means the test is promising a
  precision it does not have, which is the failure that matters when a cut score
  is applied to the result.
- **cover** — the fraction of candidates whose true ability fell inside their
  reported 95% interval.
- **overlap** — the expected proportion of items two randomly chosen candidates
  saw in common, `(N/L)S² + L/N` for a bank of `N` items and tests of length
  `L`. It ranges from `L/N` under perfectly even exposure to exactly 1 when
  everyone sits the same form, and it is the number to watch for bank security:
  a bank can have a respectable peak exposure rate and still be trivially
  harvestable if the items travel together.

Marginal numbers hide the thing a bank owner most needs to see, so every study
also reports conditionally on true ability:

```
max-information — conditional on true ability
ability              n    bias    rmse      se   calib   cover   items
----------------------------------------------------------------------
[-3.0, -2.0)         5  -0.212   1.436   0.992    0.69   0.800    25.8
[-2.0, -1.0)        27   0.122   0.346   0.397    1.15   0.963    21.9
[-1.0, 0.0)         67  -0.005   0.398   0.395    0.99   0.970    15.1
[0.0, 1.0)          61  -0.092   0.349   0.394    1.13   0.967    14.7
[1.0, 2.0)          31   0.005   0.311   0.394    1.27   1.000    18.9
[2.0, 3.0)           9  -0.076   0.519   0.413    0.80   0.889    24.0
  107 of 300 items used, 29 above an exposure rate of 0.2, overlap 0.389
```

The shape of that column of test lengths is the bank's own shape: candidates
between -1 and 1 reach the target in about 15 items, and candidates below -2
take 26 and still finish with a standard error of 0.99 and a calibration of
0.69. The bank is thin down there, and the marginal RMSE of 0.43 says nothing
about it.

Binning is on the *generating* ability, never on the estimate. Conditioning on
the estimate is a classic way to make a biased test look unbiased: the
candidates a test overestimates are exactly the ones it moves into a higher bin,
so the error gets smuggled into the conditioning variable and disappears.

### Checking the estimators

`npm run recover` answers the prior question — whether the estimators recover an
ability that is known, before any of them is trusted to estimate one that is
not. It simulates a fixed form many times at each of a set of abilities:

```
eap — mean absolute bias 0.6593, pooled RMSE 0.9384
   theta     n     mean    bias    rmse      se   calib   cover   bound
-----------------------------------------------------------------------
   -3.00   200   -1.430   1.570   1.612   0.616    0.38   0.175   0.000
   -2.00   200   -1.216   0.784   0.887   0.601    0.68   0.825   0.000
   -1.00   200   -0.774   0.226   0.481   0.581    1.21   0.980   0.000
    0.00   200   -0.002  -0.002   0.467   0.552    1.18   0.990   0.000
    1.00   200    0.757  -0.243   0.522   0.553    1.06   0.950   0.000
    2.00   200    1.376  -0.624   0.748   0.581    0.78   0.860   0.000
    3.00   200    1.835  -1.165   1.224   0.621    0.51   0.570   0.000
```

That is shrinkage, stated numerically. A candidate at 3.0 is reported at 1.84 on
average, and only 57% of them have their true ability inside their own 95%
interval, because the prior is pulling every estimate towards the population it
assumes they came from. On the same form Warm's estimator has a mean absolute
bias of 0.14 against EAP's 0.66 and MAP's 0.71. The test suite asserts these
relationships rather than the numbers: shrinkage towards the prior mean, growing
with distance from it; Warm's estimator less than half as biased as either
Bayesian estimator; maximum likelihood leaving 29% of the patterns at `theta =
-3` with no interior estimate at all, where the others resolve every one.

The `bound` column is why the tails of the maximum likelihood table are not
directly comparable to the others. Patterns with no interior maximum are
excluded from the row rather than folded in at the edge of the search window;
including them would make an estimator's apparent bias depend on how wide its
window happens to be. The fraction excluded is reported instead, which carries
the same information without pretending a bound is an estimate.

### Calibrating a bank

Everything above assumes the item parameters are known. They are not: a bank
starts as a matrix of who answered what, and the parameters have to be estimated
from it.

```bash
npm run fit -- --bank 12 --respondents 800 --target 0.9
```

```
Source: simulated: 800 respondents, 12 rasch items
Model: rasch, converged in 8 iterations (largest change 2.06e-5)
Screened: 10 respondents and 0 items removed over 2 passes; 790 respondents and 12 items calibrated

item                     p+       b   se(b)      a   infit  outfit   t(in)   flag
-----------------------------------------------------------------------------------
arrays-0000           0.759  -1.977   0.092   1.00   0.969   0.948   -0.66
graphs-0001           0.533  -0.730   0.083   1.00   1.009   1.039    0.27
dynamic-programming-0002  0.390  -0.013   0.085   1.00   0.952   0.966   -1.31
arrays-0003           0.242   0.832   0.094   1.00   0.918   0.887   -1.75
graphs-0004           0.085   2.245   0.131   1.00   0.908   0.772   -1.03
...
```

In code:

```ts
import { calibrate, itemFit, parseResponseCsv, toItems } from 'calibrate-irt';

const matrix = parseResponseCsv(csv, { index: true });
const result = calibrate(matrix, { model: 'rasch' });
const fit = itemFit(matrix, result);

result.items; // id, difficulty, standard error, proportion correct
fit.misfitting; // the items that do not behave the way the model says
toItems(result); // ready to hand to an ItemPool
```

Estimation alternates: hold the item parameters fixed and estimate every
ability, hold the abilities fixed and estimate every item, repeat until neither
moves. Each half is a well-behaved one- or two-parameter problem even though the
joint problem over thousands of parameters is not. On a simulated 200-item Rasch
bank answered by 800 people it converges in six iterations and recovers the
generating difficulties with a correlation of 0.997 and a mean absolute error of
0.078.

Three details do most of the work:

**Extreme respondents and items have to go first, and removal cascades.** A
person who answered everything correctly has no finite ability estimate, only a
lower bound; an item everybody passed has the same problem. Joint estimation
with either present does not fail loudly, it walks off towards infinity dragging
the scale with it. And screening cannot be a single sweep: dropping the strongest
candidates can leave an item nobody remaining answered correctly, which then has
to go too, which can make another person extreme. `screenExtremes` loops until a
pass removes nothing and reports what went, why, and on which pass.

**The scale has to be pinned every cycle.** Adding a constant to every ability
and every difficulty leaves the likelihood exactly unchanged, and under the 2PL
so does stretching the ability scale while shrinking the discriminations to
match. Left alone the estimates slide along those directions forever and the
convergence test never fires — not because the fit is improving but because the
parameters are moving along a ridge. Under Rasch the mean difficulty is fixed at
zero; under the 2PL, where both the location and the unit are free, the
abilities are standardised to mean zero and unit variance instead.

**The estimates are biased, and the bias has a known correction.** Because the
number of person parameters grows with the sample, the usual consistency
argument does not apply and joint difficulty estimates come out inflated away
from zero. Multiplying them by `(L - 1) / L` for a test of `L` items is the
classical fix; on the bank above it takes the mean absolute error from 0.068 to
0.060, and at 150 respondents from 0.163 to 0.152. That is a Rasch result, so it
is applied by default only there — under the 2PL the discriminations absorb part
of the same bias and the correction measurably overshoots.

### Calibrating without the person parameters

The bias correction above is a patch on something structural. Joint estimation
estimates an ability for every respondent, so the number of parameters grows
with the sample; every ability is pinned down by only as many responses as there
are items, and that noise never averages away. It lands in the item parameters
instead. Collecting ten times the data does not help, because ten times the data
arrives with ten times the ability parameters.

Marginal maximum likelihood removes the person parameters rather than estimating
them. Ability is treated as a draw from a population distribution and integrated
out, which leaves a likelihood in the item parameters alone — two per item,
however many people sat the test.

```bash
npm run mml
```

```
Source: simulated: 1500 respondents, 20 rasch items
Model: rasch, 41-point Gauss-Hermite quadrature, normal population
Marginal: converged in 12 cycles, log-likelihood -15757.172
Screened: 0 item(s) removed, all 1500 respondents kept (joint estimation had to drop 6)

item                           p+   b(mml)     se   b(jml)   diff*
------------------------------------------------------------------
arrays-0000                 0.704   -1.052  0.064   -1.632   0.110
graphs-0001                 0.549   -0.241  0.059   -0.759   0.048
dynamic-programming-0002    0.376    0.613  0.060    0.157  -0.014
arrays-0003                 0.254    1.298  0.066    0.890  -0.061
graphs-0004                 0.102    2.559  0.092    2.236  -0.147
...

Against the generating difficulties, both centred:
                corr     mae   spread
  marginal    0.9995  0.0451   0.9772
  joint       0.9995  0.0671   1.0477
  A spread ratio above one is a stretched scale. Uncorrected joint estimation
  stretches it by about L/(L-1), which on 20 items is 1.053.

Marginal log-likelihood of each solution, on the same rule:
  marginal estimates -15757.172
  joint estimates    -15906.284 (149.111 worse)
```

Both estimators agree almost perfectly on *which* items are hard — they
correlate at 0.9995 — and disagree on how hard. The joint estimates come out
with their spread inflated by 4.8 per cent where the theoretical stretch for a
20-item test is 5.3 per cent, and the marginal ones do not.

In code:

```ts
import { marginalCalibrate, toMarginalItems } from 'calibrate-irt';

const result = marginalCalibrate(matrix, { model: 'rasch' });

result.items;          // id, difficulty, standard error, whether it hit a bound
result.logLikelihood;  // the marginal log-likelihood at these parameters
result.history;        // its value after every cycle, which never goes down
toMarginalItems(result);
```

The fitting alternates in a different way from joint estimation. **The
expectation step** gives every respondent a posterior over the ability range
rather than a point estimate, and accumulates posterior-weighted counts: how
many people of each ability sat each item, and how many passed it. **The
maximisation step** then fits each item to its own column of that table, which
is a small weighted logistic regression with no person parameters in it at all.
The items decouple completely there, which is why the method scales — a
thousand-item bank is a thousand two-parameter problems.

Four things are worth saying about it.

**Perfect and zero scorers stay in.** Joint estimation has to discard them
because there is no finite ability to estimate; marginal estimation never
estimates their ability, so a perfect scorer contributes a posterior piled up at
the top of the scale and perfectly finite. Keeping them is not merely
data-thrift: the respondents a joint calibration drops are exactly the ablest
and the least able, and what is left is a truncated population. `screenExtremeItems`
therefore removes only the items that carry no information, and leaves every row
in place.

**The likelihood is checked, not assumed.** Each cycle of
expectation-maximisation is guaranteed not to decrease the marginal
log-likelihood. That is a strong enough property to test directly, and the suite
does: across several seeds and both models, every consecutive pair in `history`
is asserted non-decreasing. A violation would mean the two steps are optimising
different things, which is how this algorithm usually goes wrong. The estimator
is also scored head to head against the joint one on the marginal likelihood,
where it has to win — losing would mean it stopped short of its own target.

**There is a case with a closed form, and it is in the tests.** On a one-item
test the marginal likelihood depends on the data only through the proportion
correct, and is stationary exactly where the population-averaged probability of
a correct answer equals it. That is a scalar equation with a single root; the
test suite solves it independently by bisection and requires the estimator to
land on it to six decimal places. As a corollary, an item half the population
passes must come out at a difficulty of exactly zero, because the standard
normal is symmetric and the logistic is antisymmetric about its own location.

**The standard errors are the cross-product ones by default.** The obvious
approach — take the curvature of the expected-count likelihood at convergence —
treats the expected counts as though they had been observed. They were not: they
were reconstructed from responses whose abilities are unknown, and ignoring that
leaves out the missing information, so the intervals come out too narrow.
Working on the marginal likelihood instead avoids it, and by Fisher's identity
its gradient for one respondent is nothing new to derive — it is the posterior
expectation of the complete-data gradient, the same quantity the expectation
step already averages, accumulated per respondent rather than pooled. Summing
the outer products of those estimates the information directly. Both are
available (`errors: 'expected-counts'` gives the curvature form), and on the
same data the cross-product intervals are visibly the wider of the two. What the
cross-product form wants in return is respondents, so on a few dozen the
curvature form is the steadier choice.

The population can also be estimated rather than assumed, with
`latent: 'empirical'`. Its mean and variance are not recoverable and never could
be — they *define* the metric the item parameters are reported on — but its
shape is, and `populationSkewness` and `populationExcessKurtosis` report it. On a
population that is genuinely a three-to-one mixture of a low group and a high
one, the fitted distribution comes out clearly right-skewed and reaches a higher
marginal log-likelihood than the normal it is not. The one approximation in the
procedure lives here: re-standardising a distribution held on a fixed set of
nodes is exact in the continuum but interpolates on a grid, so with the
population estimated the likelihood can give back a fraction of that
interpolation error on a cycle. With the population held fixed it is exactly
monotone, and the tests distinguish the two cases rather than loosening both.

### Blanks, and items nobody reached

A missing response is one of two things, and they need opposite treatment. An
item the candidate never reached says nothing about them and has to be dropped:
scoring it as a failure charges the slowest candidates for items they did not
see and makes the last items of a timed test look hard. An item they reached and
left blank can say a lot, because candidates tend to skip what they expect to
get wrong, and dropping it credits them with the failures they avoided.

```ts
import { inferNotReached, parseResponseCsv, scoreOmitted, speededness } from 'calibrate-irt';

const matrix = inferNotReached(parseResponseCsv(csv));
speededness(matrix).completedShare; // the share who reached the last item they were given
const scored = scoreOmitted(matrix); // blanks scored as incorrect, unreached items left out
```

A file can mark an unreached item with `NR` (or any marker passed as
`notReached`). Where it does not, `inferNotReached` reads each row's trailing
run of blanks as the items the candidate never got to, on the assumption that
columns are in the order the items were given. Every estimator still drops both
kinds; `scoreOmitted` is the one place they are treated differently, and the
`fit` and `mml` commands reach it with `--omitted incorrect`:

```bash
npm run fit -- --file responses.csv --omitted incorrect --not-reached trailing
```

```
Source: responses.csv: 6 respondents, 4 items
Missing: 1 omitted (scored as incorrect), 4 not reached (dropped); 50.0% of respondents finished, 50.0% reached the last item
```

What each mistake costs, on twenty Rasch items and 2,000 simulated candidates
over five seeds, compared each time with the same candidates' complete
responses. When four in ten candidates stop somewhere in the last six items,
scoring what they never reached as wrong puts the last item 0.69 to 0.75 logits
too hard, while marking and dropping it keeps it within 0.06 with no consistent
sign. When candidates instead leave blank three in ten of the items they would
have failed, dropping those blanks makes the items 0.34 logits too easy on
average, and scoring them as incorrect overshoots by 0.07 to 0.09, because the
few passes they also skipped are now failures. Neither reading of an omission
is right; the second is closer when blanks are mostly failures avoided.

### Reporting a fixed form

A calibration says what the items are. Scoring says what the form does with
them, and for a fixed form that means reporting from the total score rather than
from the response pattern — which is what a programme publishes, and what a
candidate can be told and can appeal.

`npm run mml` ends with the conversion table for the form it just calibrated,
against the population it just fitted:

```
The form as a whole, on the fitted population:
  marginal reliability 0.6525 (average standard error 0.589 logits)

  score      theta      se    share
  -------------------------------
  0         -1.823   0.680     1.6%
  1         -1.385   0.645     5.4%
  2         -0.987   0.618     9.9%
  ...
  6          0.389   0.570    13.5%
  ...
  11         2.106   0.622     0.6%
  12         2.509   0.648     0.1%
```

```ts
import { conversionTable, marginalReliability, marginalScoreDistribution } from 'calibrate-irt';

conversionTable(items, population);        // ability and error for every total
marginalScoreDistribution(items, population); // the totals a cohort will produce
marginalReliability(items, population);    // how much of the spread the form sees
```

**The distribution of totals comes from a recursion, not an enumeration.** The
obvious way to work out how likely each total is at a given ability is to
enumerate response patterns and add up the ones that sum to it. That is `2^L`
patterns on a form of `L` binary items — a few thousand at ten, a hundred
million at twenty-seven — and rubric items multiply rather than double. The
recursion adds one item at a time instead: a total of `s` after `j + 1` items can
only have come from a total of `s - c` before it and a score of `c` on the new
item, so each item costs one pass over an array no longer than the maximum
score. It works because responses are independent given ability, which is the
local independence assumption the whole model rests on, and it is exact rather
than approximate — the test suite checks it against full enumeration on forms
short enough to enumerate, and against the two closed forms its moments have to
match: the mean is the test characteristic curve, and the variance is the sum of
the per-item score variances.

**Under the Rasch model the conversion table loses nothing.** The total score is
a sufficient statistic for ability there, so two candidates with the same total
have proportional likelihood functions and therefore identical posteriors:
reading ability off the table is an identity, not an approximation. The suite
asserts it as one, over all 256 patterns of an eight-item form, to nine decimal
places. Under the 2PL it is a genuine summary — a candidate who passed the
sharply discriminating items knows more than one who passed the flat ones, and
the total cannot tell them apart. On a form with discriminations from 0.5 to
2.15 the worst pattern sits more than 0.15 logits from its own row. Whether that
matters is a policy question; the point is to be able to see the size of it
rather than assume it away.

**Reliability is marginal, not classical.** Classical reliability is one number
for a whole test and assumes every candidate's error variance is the same. Under
item response theory it is not — a form measures precisely where its items sit
and poorly at the ends — so the standard error is a function of ability, as the
`se` column above shows. Marginal reliability averages the squared standard error
over the population instead of pretending it is constant, and reports
`1 - E[SE^2] / Var(theta)`. It means what classical reliability is usually taken
to mean, without the assumption that does not hold. The suite checks it against
the squared correlation between reported and generating ability on a simulated
cohort of six thousand.

Scoring works against whatever population it is given, which is why it lives
apart from the estimator in `bayes.ts`. That one takes a normal prior and builds
its own rule from it, which is right for an adaptive session where the prior is a
modelling choice made in advance. After a marginal calibration the population is
not a choice but an estimate, and it need not be normal at all.

### Finding items that do not fit

A calibrated parameter is not the same as a working item. Infit and outfit mean
squares compare each item's observed responses against what the model predicted:
both are means of squared standardised residuals, differing in whether the
residuals are weighted by their own variance. Infit weights them, which damps
the responses of candidates far from the item's difficulty — where a surprise is
cheap — and emphasises those near it, where the item is doing its work. Outfit
does not, which makes it the more sensitive of the two to a single very
unexpected answer.

In a suite test, thirty Rasch items are simulated to fit, one is answered at
random, and one has its key reversed. The two planted items are the only two
flagged; the miskeyed one comes out at an outfit of 2.17 against the random
item's 1.38, because reversing a key does not add noise so much as invert the
relationship between ability and success.

The standardised deviates use the Wilson–Hilferty cube-root transform, because a
mean square is a ratio of chi-squares and strongly right-skewed: 1.3 is
unremarkable on thirty responses and damning on three thousand, and only the
standardised form says which situation you are in.

### How concentrated exposure is

The peak exposure rate, the overlap rate and the unused fraction each say
something true about bank security, and none of them describes the shape of the
distribution.

```ts
import { exposureConcentration, exposureRatesFromIds } from 'calibrate-irt';

const rates = exposureRatesFromIds(sessions.map((session) => session.itemIds));
const shape = exposureConcentration(bank.length, rates);

shape.gini; // 0.704
shape.topDecileShare; // 0.42 — the most-exposed tenth carried 42% of everything
shape.curve; // the Lorenz curve, for plotting
```

A bank where thirty items carry sixty percent of all administrations and one
where a hundred and twenty items carry the same sixty percent can report an
identical peak rate and an identical unused fraction. Only the shape separates
them, and the shape is what says how much of the bank an attacker would have to
harvest to reconstruct most of the testing. The Gini coefficient is zero under
perfectly even use and `(n - 1) / n` when one item absorbs everything — not
one, because a bank of finite size cannot concentrate perfectly.

`bankSize` is a required argument rather than something inferred from the map
because an item that was never administered is the most concentrating thing a
bank can hold, and a curve computed only over the items that were used would
omit exactly that.

### Putting two calibrations on one metric

Item response theory fixes the ability scale only up to a linear transformation.
Multiply every ability by `A` and add `B`, divide every discrimination by `A`
and move every difficulty the same way as ability, and *every probability in the
model is unchanged*. So a bank calibrated this year and the same bank
recalibrated next year will place the same candidate at two different numbers,
and neither is wrong.

That matters the moment a test runs more than once. Without a linking step a
bank cannot grow over time, scores cannot be reported comparably across forms,
and parameters calibrated on somebody else's sample cannot be reused.

```ts
import {
  commonItems,
  linkAll,
  stockingLord,
  transformAbility,
  transformBank,
} from 'calibrate-irt';

// The same anchor items, calibrated twice on different samples.
const pairs = commonItems(thisYearsBank, lastYearsBank);

stockingLord(pairs).transform;      // { slope: 1.23, intercept: 0.74 }
linkAll(pairs);                     // all four methods, for comparison

const onOneMetric = transformBank(stockingLord(pairs).transform, thisYearsBank);
transformAbility(stockingLord(pairs).transform, 1.0); // 1.98 on the old scale
```

Four methods, in increasing order of how much of the model they use:

- `meanMean` — `A` from the ratio of mean discriminations. Cheapest, and the
  least stable: discrimination estimates are the noisiest thing a calibration
  produces, and this puts all of `A` on their ratio.
- `meanSigma` — `A` from the ratio of location standard deviations. Steadier,
  because difficulties are better determined than discriminations, but it
  ignores the discriminations completely.
- `haebara` — minimises the squared difference between the two calibrations'
  response functions, **item by item**, integrated over an ability distribution.
- `stockingLord` — minimises the same difference between the two **test
  characteristic curves**, the summed expected scores.

The last two differ in what they tolerate. Haebara asks the calibrations to
agree item by item, so a misfitting anchor item contributes no matter what the
rest of the anchor does. Stocking-Lord asks only that the totals agree, which is
what a reported number-correct score actually depends on — and lets an item that
disagrees one way be cancelled by one that disagrees the other.

A polytomous item contributes every one of its thresholds to the moment methods,
not their mean: each threshold is a separate location carrying its own evidence
about where the two scales sit. The guessing and slipping asymptotes are carried
across untouched, because they are probabilities rather than locations — the
chance of guessing a four-option item does not depend on where anyone put the
origin.

### Linking in practice

```
$ npm run link -- --seed 777

Anchor: 30 items, calibrated twice
Reference sample: 2000 respondents, ability ~ N(0, 1)
Second sample:    2000 respondents, ability ~ N(0.80, 1.30^2)

Each calibration fixes the metric to its own sample, so the two disagree
about the anchor even though it is the same anchor:

  reference scale: mean difficulty 0.050, sd 1.217
  second scale:    mean difficulty -0.564, sd 1.000

method                  A        B    criterion
--------------------------------------------------
mean-mean          1.2448   0.7522            -
mean-sigma         1.2171   0.7365            -
haebara            1.2267   0.7427      2.72e-2
stocking-lord      1.2316   0.7447      1.20e-3

Taking Stocking-Lord: a candidate at ability 1.00 on the second scale sits at 1.976 on the reference scale.
Test characteristic curves differed by up to 5.08 score points before linking and 0.10 after.
```

Five score points is the size of the problem: two candidates of identical
ability, one sitting each form, would have been reported five points apart. After
linking they are within a tenth of a point.

#### When the two calibrations did not choose the same metric

Item parameters mean nothing without the metric they were written on. The same
curve is `a = 0.7` on the normal metric, where the exponent carries a factor of
1.702, and `a = 1.1914` on the logistic metric, where it does not; both describe
one item that behaves one way. Two calibrations of one anchor, run years apart or
by different vendors, need not have made the same choice.

The slope a linking coefficient reports is the ratio of the exponents' leading
coefficients, `D a`, and not of the discriminations alone. Written out over the
same curves on the two metrics, where the right answer is the identity, that is
the difference between

```
mean-mean          1.0000   0.0000
mean-sigma         1.0000   0.0000
haebara            1.0000   0.0000
stocking-lord      1.0000   0.0000
```

and a mean/mean slope of 0.5875, which is 1/1.702 and nothing else. Mean/sigma
reads locations, which the metric does not touch; Haebara and Stocking-Lord read
curves, which the metric does not change. Only mean/mean reads the one parameter
the convention moves, and on a single-metric anchor the factor cancels from its
ratio — so the mistake is invisible on every anchor that does not span two
metrics, which is most of them.

`rajuArea` reads the same lesson. Its closed form is written in the slope of
each exponent, and reading that slope once per item rather than once for the
pair is the whole of what it takes to measure an area between two calibrations
that chose differently — the constant factors out of every term where the two
agree, so the arithmetic on a common metric is identical to the bit. The area
was always well defined; it is an area between two functions of ability, and
how each was parameterised does not enter. Only the expression had an opinion.

### Where a bank cannot measure

```ts
import { bankHealth } from 'calibrate-irt';

const health = bankHealth(items, { target: 0.3 });
health.gaps; // [{ from: 1.75, to: 3.00, worstStandardError: 0.48 }]
```

The question before writing more items is not how many you have but where the
next ones should sit. `bankHealth` walks the ability range, reports the test
information and standard error the whole bank could reach at each point, and
collapses the failures into intervals. Reporting "nothing above 1.75" is an
item-writing brief; twelve consecutive failing rows of a table is a puzzle.

The standard error is computed as though every item in the bank were
administered, which is deliberately optimistic — no candidate sees the whole
bank. That is what makes it a sufficient screen: a region the full bank cannot
measure to target is one no adaptive test over that bank will ever measure to
target.

### The posterior, not just its mean

`estimateEap` returns the posterior mean and `estimateMap` its mode, but a
session view wants the whole distribution: the shape of what is believed, and
how much of it lies where.

```ts
import { credibleInterval, posteriorDensity, posteriorMassBetween } from 'calibrate-irt';

const posterior = posteriorDensity(responses); // even grid, normalised
posterior.mean; // 0.927
posterior.sd; // 0.301
posterior.mode; // interpolated, not the highest grid point

credibleInterval(posterior, 0.95); // { lower: 0.32, upper: 1.48, width: 1.16 }
posteriorMassBetween(posterior, 0.5, 4); // 0.93 — confidence in a pass at a cut of 0.5
```

The grid is evenly spaced, which is the whole reason this exists separately
from `estimateEap`. Gauss-Hermite nodes cluster near the prior mean and are the
right choice for computing a mean, but a band drawn between them has vertices
that bunch in the middle and stretch at the tails, and the eye reads that as
structure in the posterior rather than in the quadrature.

Intervals are equal-tailed rather than highest-density, for a reportability
reason rather than a numerical one. An equal-tailed interval is a pair of
posterior quantiles, so "2.5% of the posterior lies below this candidate's
interval" is a sentence that survives being quoted in a score report. A
highest-density interval is narrower on a skewed posterior, but its endpoints
are not quantiles of anything and it can be disjoint on a bimodal posterior —
which a mixed pattern on high-guessing items really can produce.

`edgeRatio` reports how much density is still standing at the edge of the grid,
as a fraction of the peak. Everything else in the result is conditioned on the
posterior lying inside the grid, and that is the number which says whether it
does.

### Items that behave differently for different groups

The question a testing programme is asked first, and the one the rest of the
engine cannot answer: does this item work the same way for two groups of
candidates who are equally able?

```ts
import { purifiedScan, rankByEffect, scanBank } from 'calibrate-irt';

const groups = candidates.map((c) => (c.group === 'A' ? 'reference' : 'focal'));

const scan = scanBank(responses, groups);
rankByEffect(scan)[0];   // the largest effect in the bank
scan.flagged;            // items classified B or C by the ETS rule

const pure = purifiedScan(responses, groups);
pure.anchor;             // the items the criterion should be built from
pure.converged;          // whether the flagged set reached a fixed point
```

Everything here rests on one idea. Candidates are stratified by a matching
score — a proxy for ability — and the two groups are compared **only within a
level of it**. That is what separates the two things a raw comparison of
proportions runs together:

- **Impact** is a real difference in ability between the groups. It is not bias.
  A programme that removed every item showing impact would be removing the test.
- **DIF** is an item whose response function differs between the groups *at
  equal ability*. Only this is the item's fault.

On simulated data where the focal group is eight tenths of a logit less able and
no item has been touched, the scan flags nothing. An unmatched comparison would
flag the entire bank.

Four statistics, and they answer different questions:

- `mantelHaenszel` — the common odds ratio across strata, its continuity-corrected
  chi-square, and the ETS delta effect size with the A/B/C classification built
  on it. Fits no model and estimates no ability, which is why it is the
  operational standard: an item flagged here is flagged by arithmetic on the
  observed counts.
- `standardizedDifference` — the average gap in proportion correct, weighted by
  the focal group's own distribution. Mantel-Haenszel assumes one odds ratio
  describes every stratum; this assumes nothing about the shape. When they
  disagree, the item's effect is not constant across the range, and that is the
  finding.
- `generalizedMantel` — Mantel's statistic for a rubric-scored item, where there
  is no pair of cells to take the odds of. On a two-category item it reproduces
  the uncorrected Mantel-Haenszel chi-square exactly, by a different route.
- `standardizedMeanDifference` — the same average gap in score points, and in
  standard deviations of the item score so that rubrics of different lengths
  can be compared.

### Why the matching criterion has to be purified

The criterion is the total score, and the total score is made of the items. So
if some items are biased against the focal group, the criterion is biased
against the focal group — and every **unbiased** item will look slightly biased
the other way when measured against it. Contamination in the criterion spreads
to every item's result.

```
$ npm run dif
Form: 18 items, 2500 candidates per group
Impact: the focal group is 0.60 logits less able — a real difference, not bias
Planted uniform DIF (1.60 logits harder for the focal group): q-002, q-004, q-006, q-008, q-010, q-012
Planted non-uniform DIF (flattened curve): q-014

Large effects against the whole form: q-002, q-004, q-005, q-006, q-008, q-009, q-010, q-012, q-014
Of those, q-005, q-009 were never touched.

Purified in 3 rounds (converged), criterion now 11 items:
Large effects after purification: q-002, q-004, q-006, q-008, q-010, q-012, q-014

Against the planted truth: 6 of 6 uniform effects recovered as large, 1 of 1 non-uniform, 0 spurious.
```

Two fair items dragged in by a bent criterion, and both gone after three rounds
of removing what flagged and re-scanning against what was left. The studied item
stays in its own matching score throughout, flagged or not: taking it out makes
the criterion and the response independent, which sounds cleaner and introduces
a worse bias, because every item is then judged against a criterion measuring a
slightly different construct from the item itself.

Purification is declared converged only when a round flags exactly what the
previous round flagged. A set that oscillates exhausts its budget and is
reported unconverged rather than returning whichever round happened to be last —
flags that depend on where the iteration stopped are not a result.

### What a matched-group method cannot see

An item whose curves **cross** favours one group below the crossing point and
the other above it. A pooled odds ratio averages those two advantages together,
so how much survives depends entirely on where the two groups sit relative to
the crossing:

```
The non-uniform item (q-014) reached 2.04 delta here, and 1 of 1 was called large.
Running the same item again with the ability difference removed — no impact,
nothing else shifted — reaches only 1.47.
```

Same item, same shift, same sample size. With the groups sitting on top of each
other the two advantages cancel and the item nearly disappears; with the focal
group displaced down the scale they are sampled on opposite sides of the
crossing and much of the effect reads as uniform. A matched-group method cannot
tell a large crossing effect from a small uniform one, which is the argument for
a method that models the interaction directly — the next two sections.

### Separating the two kinds of DIF

A pooled odds ratio has no term for an interaction, so it cannot say whether an
item is uniformly harder for one group or harder for one group only at one end
of the scale. Regression can, because the interaction is a column in the model.

```ts
import { logisticDif, matchedSample } from 'calibrate-irt';

const { observations } = matchedSample(responses, groups, item, { anchor: pure.anchor });
const result = logisticDif(observations);

result.uniform;       // is the item harder for one group at every ability?
result.nonUniform;    // does the gap change across the range?
result.deltaRSquared; // effect size, which does not grow with the sample
result.converged;     // separation is common; a diverging fit is not a finding
```

Four nested models are fitted by iteratively reweighted least squares — an
intercept, the matching score, the score plus group, and the score plus group
plus their product — and the differences between successive log-likelihoods are
the tests. The order matters: the interaction is tested **after** the uniform
component, or a plain difficulty shift would be charged to the interaction
whenever the groups' score distributions differ, which they always do.

```
item        uniform          p  crossing          p     dR2  class planted
q-006         621.0   4.5e-137       1.4     0.2343  0.1099  C     yes
q-004         598.1   4.4e-132       0.3     0.5973  0.1070  C     yes
q-012         347.7    1.3e-77       2.4     0.1185  0.0838  C     yes
q-014         163.9    1.6e-37      30.1     4.2e-8  0.0469  B     yes
q-009           2.1     0.1449       3.6     0.0589  0.0011  A
```

The six uniformly shifted items carry group terms in the hundreds and
interactions under 2.5 — nothing, correctly, because they are harder for the
focal group by the same amount at every ability. The crossing item `q-014` is
the only one with an interaction, at 30.1. The Mantel-Haenszel scan called that
same item moderate.

**On the effect-size boundaries.** Two cut-point sets are published and they
disagree by a factor of nearly four. The narrower pair is the default here, on
evidence rather than taste: a pseudo-R-squared is not a proportion of variance
and does not reach the values the wider pair's intuition expects. On an item made
a full logit harder for the focal group, with a combined p-value near `1e-34`,
the change in Nagelkerke R-squared is 0.076 — large under the narrower pair and
*negligible* under the wider one. Both are exported as `EFFECT_RULES`; a
classifier that calls that item negligible is not being conservative.

### Measuring the gap between two calibrations directly

Every method above needs a matching score, and a matching score can be
contaminated. Raju's area measures need none: calibrate the item separately in
each group, put the two calibrations on one metric, and measure the area between
the response functions.

```ts
import { areaScan, rajuArea, rankByArea } from 'calibrate-irt';

const area = rajuArea(referenceCalibration, focalCalibration);
area.signed;           // the uniform component; cancels where the curves cross
area.unsigned;         // the total departure; cannot cancel
area.crossing;         // the ability at which the item changes sides
area.nonUniformShare;  // 0 when the curves are parallel, 1 on a clean crossing
```

The pair is the point. Both have exact closed forms for the models without a
lower asymptote, so the implementation is checked against numerical integration
of the very curves it claims to describe, to nine decimal places.

```
item        signed  unsigned  crossing   share  planted
q-014       -0.589     4.239      0.94    0.86  yes
q-012       -2.037     2.039     -2.96    0.00  yes
q-010       -1.715     1.715    -13.51    0.00  yes
q-004       -1.499     1.499    -46.31    0.00  yes
q-016        0.439     0.584      0.27    0.25
```

The six uniformly shifted items have their two areas equal to three decimal
places and a non-uniform share of zero: parallel curves, nothing crossing. The
crossing item `q-014` ranks first on unsigned area at 4.24 while its signed area
is −0.59, and 86 per cent of its departure cancels the moment the sign is kept.
Ranking on the signed area alone would have buried it in the middle of the bank.

The crossing at ability 0.94 is the number none of the pooled statistics can
produce, and the one an item reviewer actually needs: it says *where* the item
changes sides, which decides whether the unfairness falls anywhere near the
candidates who will sit the form.

Unequal asymptotes are refused rather than approximated. Two curves that do not
meet at the tails stay a constant distance apart forever, so the area between
them is infinite, and no finite number describes it.

### Candidates who did not answer the way the model says

Item fit asks whether an item behaves for the population the way the model
says. The same question can be asked of a candidate. A pattern that misses easy
items and answers hard ones is improbable under any single ability, and the
estimate reported for it summarises something that is not there — a candidate
who guessed, who was interrupted, who knew part of the form in advance, or who
is being measured on a trait the form does not test. The statistic cannot tell
those apart, which is why it flags a pattern for a human rather than correcting
it.

```ts
import { estimateMle, personFit, scanPersons } from 'calibrate-irt';

const estimate = estimateMle(responses);
const fit = personFit(responses, estimate.theta);
fit.lz; // standardised log-likelihood: negative means less likely than expected
fit.lzStar; // the same, corrected for the ability being estimated from these responses
fit.infit; // information-weighted mean square residual, near 1 when the pattern fits
fit.outfit; // unweighted, so the items furthest from the candidate dominate it

scanPersons(sitting); // everyone below the one-sided 5% point, worst first
```

`lz` is standard normal when the ability is **known**. Substituting an estimate
made from the same responses is not free: the estimator has already moved the
ability towards whatever those responses said, which absorbs part of the
discrepancy the statistic is trying to measure. What comes back has a variance
below one and a test that rejects less often than it claims — conservative,
which is the direction that quietly does nothing.

Writing the statistic as `D(theta) = sum (x - P) r` with `r = ln(P / Q)`, and
taking the estimator to solve `sum w (x - P) = 0` with `w = D a` — which the
maximum likelihood estimator does — a first-order expansion in `thetaHat` gives

```
D(thetaHat) ~ sum (x - P) (r - c w),    c = sum PQ r w / sum PQ w^2
```

so the variance to divide by is `sum PQ (r - c w)^2` and not `sum PQ r^2`. The
correction subtracts the part of the statistic the estimator has already spent.
It is a projection, so the corrected variance is always the smaller of the two
and `lzStar` is never nearer zero than `lz`. Measured over 3,000 model-conforming
candidates on a forty-item form: `lz` at the true ability has a standard
deviation of 0.99, `lz` at the estimate 0.91, and `lzStar` at the estimate 1.00.

The moments are summed over categories rather than over right and wrong, so a
rubric item needs no second code path — for a two-category item the sums reduce
to `P lnP + Q lnQ` and `PQ ln(P/Q)^2` exactly. The correction is not general in
the same way: it is stated for the weights of the dichotomous score equation,
so a pattern containing a polytomous item reports `lzStar` as `null` rather
than a number that would look right.

#### What it catches, and what it does not

`npm run misfit` plants departures in a simulated sitting and scores the scan
against the key:

```
  departure             found   false+   mean lz   sd lz  mean lz*  sd lz*
  none                     --     5.5%     0.074   0.918     0.086   1.010
  preknowledge          99.0%     5.8%     0.081   0.925     0.094   1.019
  careless              94.0%     6.1%     0.039   0.909     0.045   0.996
  guessing              53.4%     4.7%     0.081   0.883     0.095   0.976
  guessing, ordered     39.3%     5.6%     0.082   0.905     0.093   0.999
```

The `none` row is the calibration check: nothing was done to anyone, so the
false positive rate sits near the nominal 5% and the two spreads show what the
correction is for.

The two guessing rows are the same behaviour, on the same bank, differing only
in the order the items are administered in. Guessing runs to the end of the
form, so what it costs depends on what is at the end. In a bank in no
particular order the guessed items sit at an average difficulty and the
residuals are large; order the form easiest-to-hardest and they land where the
candidate was unlikely to succeed anyway, where one answer in four is close to
what the model already expects and there is little left for a residual to find.
The detection rate is a property of the form as much as of the statistic, which
is why the command reports each departure as its own sitting rather than
averaging one number over a mixture of them.

A scan over a whole sitting is also a multiple-comparison problem: at a nominal
5%, a thousand well-behaved candidates produce about fifty flags. The count is
where a review starts, not a verdict on anyone.

## The web interface

```bash
npm run web
```

An adaptive session in the browser, over a bank that mixes both item formats:
answer a multiple-choice item as correct or incorrect and a rubric item at any
of its levels, or let a simulated candidate at a chosen ability answer them, and
watch the posterior tighten per response. The selection policy, the target
standard error, the length ceiling, the simulated ability and the share of the
bank that is rubric-scored are all live controls, and every panel re-renders
from the same configuration.

Six panels:

- **Session** — the item awaiting a response and its parameters, the running
  estimate, the raw score as points out of points available, and the stopping
  rule's verdict.
- **Ability posterior** — the density with its nested 50, 80 and 95 percent
  credible bands, redrawn per response.
- **Category response curves** — every category of the pending item across the
  ability range, labelled at its own peak, with the item's information below.
- **Expected score** — the test characteristic curve over the administered
  items, with the observed score marked against it.
- **Information and precision** — test information across the ability range,
  with a rug of item locations along the baseline, and the standard error of
  measurement below it on the same ability axis.
- **Bank coverage and exposure** — the standard error the whole bank could
  reach at each ability, with its coverage gaps and its format mix, and a
  Lorenz curve over item exposure across a simulated population.

Five decisions shaped it.

**No bundler and no runtime dependencies.** `tsc` emits ES modules whose import
specifiers are already what a browser resolves, so the browser loads the
library directly — the same files a consumer would import, exercised the way a
consumer would exercise them, with nothing in between that could paper over a
mistake. Compiling with `rootDir` at the repository root preserves the relative
path from the interface to `src`, so one specifier works both in the
TypeScript source and in the emitted JavaScript. The charts are hand-written
SVG for the same reason: a linear scale, an axis that lands on round numbers
and a band between two edges are a few lines each, which is less than the cost
of a chart library on a page whose point is that it has none.

**The headline figure is the estimate the engine reports.** The posterior mean
sits beside it as its own labelled readout rather than in the headline. The two
disagree slightly by construction — one is the weighted likelihood estimate,
the other the mean of the posterior — and a headline showing one while the
transcript showed the other reads as an arithmetic error rather than as two
estimators.

**No panel has two vertical axes.** Test information and the standard error of
measurement are the obvious candidate: they are two views of one quantity and
they fit neatly on one plot with an axis on each side. But they are
reciprocally related, so the point where the two lines cross is set entirely by
the two ranges chosen and says nothing about the test. They are stacked on one
shared ability axis instead, which keeps every comparison horizontal — the only
direction in which those two quantities are comparable.

**A rubric score is not a right/wrong verdict, anywhere on the page.** The score
column renders a rubric level as points out of the maximum, because reading any
category that is not 1 as "wrong" turns a 3 of 4 — a strong performance — into
a failure. The answer row is rebuilt per item rather than fixed, and the
keyboard map is read at the keypress: a digit above the pending item's maximum
does nothing, rather than being clamped to a score the candidate did not earn.

**Ordered categories take one hue, not several.** A rubric's levels are
ordered — a 3 is a better answer than a 2 — so they are not five identities to
be told apart but one scale to be read along, and they get a single hue at
stepped lightness. Five slots from the series palette would say these curves are
unrelated, which is the one thing about them that is false. The ramp is
re-stepped for each theme rather than flipped, every step clears 2:1 against its
own surface, and each curve is labelled at its own peak — both because the
curves cross constantly and because identity should never rest on colour alone.

The category panel is there to answer a question the parameters cannot.
`a = 2.49  b = [−0.36, +1.01, +1.56]` is the whole item, but nobody reads a
threshold vector and sees whether the middle levels are ever modal. A level that
is modal nowhere is one the model never expects to be anybody's most likely
score — two thresholds collapsed onto each other, and a level that separates
nothing. `modalCategories` and `deadCategories` compute it, the panel names it
in the caption, and `npm run mixed` reports it for every rubric item it
administered.

The first thing that report found was a bug in the bank generator. Whether a
middle level is ever modal depends on the threshold gap measured in the item's
own metric, not in raw logits: for a graded item the level is modal somewhere
exactly when `a · (b_k − b_{k−1})` exceeds `2 ln 2`, a bound that does not
depend on `a` at all. `syntheticMixedBank` had been spreading every item at one
flat logit, which is below that bound for any item less discriminating than
1.39 — most of a bank drawn from a lognormal centred at 1.1 — and three quarters
of its rubrics carried a level that separated nothing. Spacing in the right
metric cuts that by more than half. It does not reach zero, and should not: a
weakly discriminating item genuinely cannot separate five ordered levels inside
the ability range a test can reach, and a generator that always managed it would
make every rubric look better than rubrics are.

Running it on a mixed bank surfaces something the numbers alone hide. Set the
rubric share to 0.2 and run the 250 simulated candidates: the test gets shorter,
which looks like good news, and the exposure Gini goes from 0.70 to 0.84 with
seven items in ten never administered at all. A rubric item carries several
times the information of a dichotomous one, so unconstrained maximum information
takes the rubrics until they run out. Switching the policy to randomesque
spreads it back out and pays for it in length.

## Design decisions

**One parameterisation, not four.** The obvious alternative is a discriminated
union with a case per model and a `switch` in every function. Collapsing all
four onto the 4PL means the response function, its derivative and the
information function each exist once. The cost is that an invalid combination is
representable, which is why `validateItemParameters` runs at construction and
`describeModel` can report which model a parameter set really is.

**The general information formula, not the per-model shortcuts.** Textbooks give
`D^2 a^2 P Q` for the 2PL and the Birnbaum form for the 3PL. Both are algebraic
consequences of `[P']^2 / (PQ)`, so the engine computes the general form and the
test suite asserts that the shortcuts agree with it — the shortcuts become
checks rather than code paths.

**Failing loudly on the parameters that break estimation.** A discrimination
above about 20 turns the response curve into a step function within float
precision; the likelihood then has no usable gradient and every estimator
silently stops converging. Rejecting that at construction, with the offending
field named, is far cheaper to diagnose than a session that quietly returns
garbage.

**Two threshold conventions, not one.** It would be tidier to store polytomous
thresholds in a single canonical form and convert. But a graded boundary and a
partial credit step are different quantities that happen to be the same shape:
one is cumulative, one is adjacent, and only the first has to be ordered.
Collapsing them would either impose an ordering constraint the partial credit
models do not have — discarding the diagnostically useful case of a reversed
step — or drop the constraint the graded model cannot do without. They stay
distinct, and `validatePolytomousParameters` applies the rule that belongs to
each.

**Discriminating on parameter shape, not on a tag field.** A mixed bank has to
tell its two item formats apart. A `kind: 'polytomous'` field would be
representable in a state that contradicts the parameters beside it. Testing for
the presence of `thresholds` cannot: the discriminator is the thing that
actually differs.

**One likelihood over categories, not two code paths.** The alternative was to
keep the dichotomous likelihood and add a parallel polytomous one. That would
have meant every estimator, every stopping rule and every selection policy
existing twice, and the two drifting. Rewriting the likelihood over category
indices instead makes the dichotomous case fall out as the two-category
special case. The evidence that this changed nothing is that the whole existing
suite — most of it dichotomous — passes untouched against the generalised code.

**One simulation draw convention.** `simulateCategory` delegates to
`simulateResponse` for dichotomous items rather than deriving them through its
own inverse-CDF loop. Both consume one uniform draw and both give the same
distribution, but they map a given draw to opposite outcomes: walking `[Q, P]`
upward returns 1 when `draw >= Q`, while the Bernoulli comparison returns 1 when
`draw < P`. Two conventions in one engine would mean a seeded simulation gave
different answers depending on which function the caller reached for, and every
replayable transcript would quietly change meaning.

**Optimising log(A), not A.** The linking slope must stay positive: a negative
one reverses the ability order, and the item constructors reject it. Given a raw
`A`, a simplex will happily reflect across zero and spend its budget in a region
where every candidate throws. Searching on the logarithm makes positivity a
property of the parameterisation rather than a constraint the search has to be
told about.

**Several starting points for the criterion searches.** Both criteria have a
spurious basin at large slopes, and it is a property of the objective rather
than a numerical artefact: dividing every discrimination by a large `A` flattens
each transformed response curve towards its midpoint, and a flat curve near the
middle of the probability range scores better against the target curves than a
steep curve in the wrong place. On a 30-item anchor the Haebara criterion falls
from 12.09 at the true slope to 1.60 at six times it. A single-start search from
a bad guess slides down that slope and returns a confident, converged, wrong
answer. Both moment methods are closed-form and effectively free, so the search
runs from each of them plus the identity and keeps the lowest criterion.

**Refusing to rescale a partial credit item.** The model fixes discrimination at
1 by definition, so rescaling one moves it into the generalized partial credit
family. Doing that silently would change what the item *is* while appearing only
to move it, so it throws instead.

**Bracket first, then Newton.** The 3PL log-likelihood is not guaranteed to be
unimodal, and its observed information can be negative — a correct answer to a
hard, high-guessing item sits on a convex stretch of the surface. A raw Newton
step there walks uphill in the wrong direction and leaves the ability range
entirely. The estimator scans for a sign change in the score function, then runs
Newton steps confined to that bracket, falling back to bisection whenever a step
would escape it. Slightly slower on easy problems; it cannot diverge.

**Content balancing is a hard restriction, not a penalty term.** The tempting
alternative is to subtract a content penalty from the information score, which
produces tests that are *nearly* balanced. "Nearly" is not a claim a testing
programme can put in a report: a test that promises 40% data structures has to
deliver 40% data structures. Restricting the candidate set to the domain
furthest behind target, then letting the psychometric rule choose inside it,
makes the blueprint an invariant rather than a preference.

**Every source of randomness is a seeded generator passed in.** Selection
policies receive an `Rng` in their context and are forbidden `Math.random`. A
policy whose behaviour cannot be replayed cannot be compared against another
one, and a session that cannot be replayed cannot be audited after a candidate
disputes their score.

**The session's status is enforced, not advisory.** Calling `submit` before
`nextItem`, or `nextItem` twice in a row, throws. A session that quietly accepts
a response to an item it never administered produces a transcript that cannot be
trusted, and the only reason to keep a transcript is that it can be.

**Every examinee in a study is seeded from their index, not from a shared
stream.** The obvious implementation threads one generator through the loop,
which makes examinee `i` depend on how much randomness the `i - 1` before them
consumed — and that, in turn, depends on the policy under test. A comparison
built that way is not a controlled comparison, because the examinees differ
between the arms. Deriving each examinee's seed from their index makes them
identical across policies and identical whether the study runs ten of them or
ten thousand, which is asserted in the test suite rather than assumed.

**Boundary patterns are excluded from a recovery row, not clamped into it.** An
all-correct pattern has no maximum likelihood estimate; reporting the edge of the
search window as though it were one would make the estimator's measured bias a
function of how wide that window was configured to be. The row reports the
fraction excluded instead, which says the same thing without inventing a number.

**Recovery is judged on centred parameters, not raw ones.** Joint estimation
identifies the parameters only up to the origin of the scale, and the calibrator
picks that origin by convention. A generating bank has no reason to share it, so
comparing raw numbers reports the difference between two conventions as though
it were estimation error — on a short bank that difference dominates everything
else, and it is not an error at all.

**Both calibration methods, not just the better one.** Marginal maximum
likelihood is the more defensible estimator and joint estimation could have been
replaced by it. It is kept because the two answer different questions: joint
estimation produces an ability for every respondent as a by-product, which the
fit statistics and the bank health report consume directly, and it converges in
a fraction of the cycles. Keeping both also makes the bias visible instead of
asserted — `npm run mml` runs them on the same responses and shows the stretch.

**The expected counts are held per item, not per node alone.** A single table of
counts indexed by ability node would be smaller and would be correct if everyone
answered everything. With missing responses it is silently wrong: a respondent
who skipped one item would still be counted as having sat it. Indexing the
counts by item as well as by node costs memory proportional to the bank and
makes a skipped item contribute to nothing.

**Standard errors from the cross-product, not from the curvature.** The
curvature of the expected-count likelihood is what most implementations report
and is the cheaper of the two. It also treats reconstructed counts as observed
data, which leaves out the uncertainty in the reconstruction and gives intervals
that are too narrow. The cross-product form works on the marginal likelihood
itself and does not, so it is the default; the curvature form stays available
because on a small sample the outer product of a few dozen vectors is the noisier
estimate of the two.

**Scoring takes a population, not a prior.** The Bayesian estimators take a
normal prior and build their own quadrature rule from its mean and standard
deviation, which is the right interface for an adaptive session: there the prior
is a modelling choice made before anyone answers anything. Scoring a calibrated
form is the other case — the population is an estimate that came out of the
calibration, and it need not be normal — so it takes the rule directly and uses
it as given rather than re-deriving one from two moments it may not have.

**Tests check against closed forms, not against previous output.** `P(b) = 0.5`
for the 2PL, `(1 + c) / 2` for the 3PL, an information peak of `a^2 / 4` at
`theta = b`, and a 3PL peak at `b + ln[(1 + sqrt(1 + 8c)) / 2] / (D a)` are all
derivable by hand. Snapshotting the implementation's own numbers would lock in
whatever it does today, including its bugs.

## License

MIT
