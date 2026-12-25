const rows = (s) => s.trim().split("\n").map((l) => l.trim().split("|").map((x) => x.trim()));

/** word | synonym | antonym | theme (words of the same theme are never used as wrong options) | level */
export const WORDS = rows(`abundant|plentiful|scarce|qty|e
brave|courageous|cowardly|fear|e
candid|frank|evasive|truth|m
diligent|hardworking|lazy|work|e
eager|keen|reluctant|will|e
fragile|delicate|sturdy|strength|e
generous|charitable|stingy|money|e
hostile|unfriendly|welcoming|friend|e
immense|huge|tiny|size|e
jovial|cheerful|gloomy|mood|m
lucid|clear|confusing|clear|m
meticulous|careful|careless|care|m
novel|new|old-fashioned|age|e
obstinate|stubborn|flexible|will|m
prudent|wise|reckless|care|m
rapid|swift|slow|speed|e
serene|calm|agitated|calm|m
trivial|unimportant|significant|value|e
vacant|empty|occupied|full|e
wary|cautious|trusting|care|m
abandon|desert|keep|leave|e
benevolent|kindly|cruel|kind|m
concise|brief|lengthy|length|e
deplete|exhaust|replenish|full|m
elated|overjoyed|dejected|mood|m
feeble|weak|robust|strength|e
genuine|authentic|fake|truth|e
hinder|obstruct|assist|help|m
impartial|unbiased|prejudiced|fair|m
jeopardy|danger|safety|safe|m
keen|sharp|dull|sharp|e
lethargic|sluggish|energetic|speed|m
mandatory|compulsory|optional|must|e
notorious|infamous|unknown|fame|m
optimistic|hopeful|pessimistic|hope|e
persuade|convince|dissuade|talk|e
quench|satisfy|intensify|full|h
relinquish|surrender|retain|leave|h
scanty|meagre|ample|qty|m
taciturn|reserved|talkative|talk|h
unanimous|undivided|split|group|m
verbose|wordy|succinct|length|h
wither|shrivel|bloom|grow|m
zealous|passionate|indifferent|will|m
affluent|wealthy|poor|money|m
barren|infertile|productive|grow|m
clumsy|awkward|graceful|skill|e
docile|obedient|unruly|obey|m
eloquent|expressive|inarticulate|talk|h
frugal|thrifty|extravagant|money|m
gullible|naive|sceptical|trust|m
humble|modest|arrogant|pride|e
inevitable|unavoidable|preventable|must|m
judicious|sensible|foolish|sense|h
lenient|mild|strict|rule|m
mitigate|lessen|aggravate|change|h
negligent|inattentive|vigilant|care|h
opaque|cloudy|transparent|clear|m
placate|pacify|provoke|calm|h
quaint|charmingly unusual|ordinary|age|h
rebuke|scold|praise|praise|m
sporadic|occasional|constant|often|h
tedious|boring|exciting|interest|m
urban|metropolitan|rural|place|e
versatile|adaptable|limited|skill|m
wane|decline|increase|change|h
yield|produce|withhold|give|m
adversity|hardship|prosperity|luck|m
blunt|outspoken|tactful|talk|m
conceal|hide|reveal|hide|e
dwindle|shrink|expand|size|m
erratic|unpredictable|consistent|often|h
futile|pointless|useful|value|m
gregarious|sociable|solitary|friend|h
haughty|proud|humble|pride|m
impeccable|flawless|faulty|perfect|h
jubilant|triumphant|sorrowful|mood|h
laud|commend|criticise|praise|h
malice|spite|goodwill|kind|h
nimble|agile|stiff|speed|m
ominous|threatening|promising|hope|h
pertinent|relevant|unrelated|link|m
reluctant|unwilling|enthusiastic|will|m
superficial|shallow|profound|depth|m
tranquil|peaceful|turbulent|calm|m
vague|unclear|definite|clear|e
adept|skilled|incompetent|skill|m
brittle|breakable|tough|strength|m
coarse|rough|smooth|touch|e
dearth|shortage|surplus|qty|h
exonerate|acquit|convict|law|h
fickle|changeable|steadfast|often|h
gratify|please|displease|mood|m
hazardous|risky|secure|safe|e
impede|block|facilitate|help|h
lavish|luxurious|simple|money|m
mundane|everyday|extraordinary|interest|h
nurture|foster|neglect|grow|m
obscure|hidden|famous|fame|m
prolific|fruitful|unproductive|grow|h
resilient|tough|delicate|strength|m
stringent|rigid|relaxed|rule|h
tentative|provisional|final|sure|h
uphold|support|oppose|help|m
vindictive|vengeful|forgiving|kind|h
aloof|distant|approachable|friend|m
callous|heartless|compassionate|kind|h
dormant|inactive|active|work|m
enormous|gigantic|minute|size|e
fortify|strengthen|weaken|strength|m
hasty|hurried|unhurried|speed|e
intricate|complicated|straightforward|clear|m
lament|mourn|rejoice|mood|h
meander|wander|go straight|move|h
nostalgic|longing for the past|forward-looking|age|m
pompous|self-important|unassuming|pride|h
scrutinise|examine|overlook|care|m`);

export const IDIOMS = rows(`a piece of cake|something very easy
once in a blue moon|very rarely
break the ice|start a conversation in an awkward situation
hit the nail on the head|describe exactly what is causing a situation
bite the bullet|face something unpleasant with courage
let the cat out of the bag|reveal a secret by mistake
burn the midnight oil|work or study late into the night
cost an arm and a leg|be very expensive
under the weather|slightly ill
spill the beans|give away secret information
call it a day|stop working for now
barking up the wrong tree|looking for a solution in the wrong place
beat around the bush|avoid talking about the main point
kill two birds with one stone|achieve two aims with one action
the ball is in your court|it is your turn to act
cut corners|do something poorly to save time or money
get cold feet|become too nervous to do something
go the extra mile|make more effort than expected
hang by a thread|be in a very risky situation
in hot water|in trouble
jump on the bandwagon|join others in a popular activity
keep an eye on|watch carefully
leave no stone unturned|try every possible way
miss the boat|lose an opportunity
on cloud nine|extremely happy
pull someone's leg|joke with someone
rain cats and dogs|rain very heavily
see eye to eye|agree fully
sit on the fence|avoid taking sides
steal someone's thunder|take credit for another person's work
take with a pinch of salt|not believe completely
the last straw|the final problem in a series
turn over a new leaf|start behaving in a better way
throw in the towel|give up
a blessing in disguise|a good thing that seemed bad at first
add fuel to the fire|make a bad situation worse
at the eleventh hour|at the last possible moment
back to square one|return to the starting point
bed of roses|an easy and pleasant situation
blow one's own trumpet|praise oneself
burn one's bridges|do something that makes going back impossible
by the skin of one's teeth|only just
cry over spilt milk|regret something that cannot be undone
cut to the chase|get to the point quickly
face the music|accept the results of one's actions
a feather in one's cap|an achievement to be proud of
fish out of water|a person in unfamiliar surroundings
get out of hand|become difficult to control
give the benefit of the doubt|choose to believe someone without proof
have a chip on one's shoulder|be easily offended about something in the past
hit the sack|go to bed
in the nick of time|just before it is too late
keep one's fingers crossed|hope for good luck
know the ropes|understand how something is done
make ends meet|manage on a small income
a white elephant|a costly possession that is of little use
nip in the bud|stop something at an early stage
off the hook|free from blame or duty
on thin ice|taking a risk that may cause trouble
once bitten, twice shy|made careful by a bad experience
out of the blue|without any warning
pass the buck|shift responsibility to someone else
play second fiddle|have a less important role
pull up one's socks|make an effort to improve
put all one's eggs in one basket|depend on a single plan
read between the lines|find a hidden meaning
red tape|too many official rules
rock the boat|upset a stable situation
smell a rat|suspect that something is wrong
speak of the devil|the person just mentioned has appeared
strike while the iron is hot|act at the best moment
a storm in a teacup|great excitement over a small matter
take the bull by the horns|deal with a problem directly
through thick and thin|in good times and bad times
tie the knot|get married
the tip of the iceberg|a small visible part of a bigger problem
turn a blind eye|pretend not to notice
twist someone's arm|pressure someone into doing something
up in arms|very angry and protesting
wash one's hands of|refuse to be responsible for any longer
wear one's heart on one's sleeve|show feelings openly
a wild goose chase|a hopeless search
the writing on the wall|clear signs that something bad will happen
your guess is as good as mine|I do not know either
a bolt from the blue|a sudden, unexpected event
bury the hatchet|end a quarrel
be all ears|listen with full attention
a hard nut to crack|a difficult problem or person
have an axe to grind|have a private reason for doing something
at one's wits' end|too worried to know what to do next
cry wolf|raise a false alarm
draw the line|set a limit
eat humble pie|admit that one was wrong
from scratch|from the very beginning
go down in flames|fail suddenly and completely
hold one's horses|wait and be patient
in black and white|in writing
a jack of all trades|someone who can do many kinds of work
keep one's chin up|stay cheerful in difficulty
lend an ear|listen with sympathy
make a mountain out of a molehill|exaggerate a small problem
not one's cup of tea|not something one enjoys
a rule of thumb|a rough practical guide
run out of steam|lose energy or interest
the apple of one's eye|a person who is loved very much
think outside the box|find new and creative ideas
a slap on the wrist|a mild punishment
cross that bridge when one comes to it|deal with a problem only when it happens`);

/** definition | word | group */
export const ONEWORD = rows(`a person who loves books|bibliophile|person
a person who hates mankind|misanthrope|person
a person who speaks many languages|polyglot|person
a person who does not believe in God|atheist|person
a person who is unsure whether God exists|agnostic|person
one who eats human flesh|cannibal|person
one who knows everything|omniscient|quality
present everywhere at the same time|omnipresent|quality
having unlimited power|omnipotent|quality
a person who walks in sleep|somnambulist|person
a person who walks on foot|pedestrian|person
one who collects stamps|philatelist|person
one who collects or studies coins|numismatist|person
one who works for the welfare of others|philanthropist|person
a person new to a field|novice|person
a person who looks at the bright side of things|optimist|person
one who thinks only of personal gain|egoist|person
a person who can use both hands equally well|ambidextrous|quality
a speech made without preparation|extempore|speech
the first speech made by a person|maiden speech|speech
a speech delivered when alone on stage|soliloquy|speech
fear of closed spaces|claustrophobia|fear
fear of heights|acrophobia|fear
fear of water|hydrophobia|fear
fear of foreigners|xenophobia|fear
fear of open spaces|agoraphobia|fear
fear of darkness|nyctophobia|fear
the killing of a human being|homicide|kill
the killing of one's father|patricide|kill
the killing of one's mother|matricide|kill
the killing of one's brother|fratricide|kill
the killing of a king|regicide|kill
the killing of a whole race|genocide|kill
the killing of an infant|infanticide|kill
government by the people|democracy|govt
government by a king or queen|monarchy|govt
government by the rich|plutocracy|govt
government by officials|bureaucracy|govt
government by a small group|oligarchy|govt
government by one person with full power|autocracy|govt
absence of government|anarchy|govt
the study of ancient remains|archaeology|study
the study of insects|entomology|study
the study of birds|ornithology|study
the study of human society|sociology|study
the study of the skin and its diseases|dermatology|study
the study of the origin of words|etymology|study
the study of earthquakes|seismology|study
the study of weather|meteorology|study
a place where bees are kept|apiary|place
a place where birds are kept|aviary|place
a place where clothes are kept|wardrobe|place
a place where dead bodies are kept|mortuary|place
a place where grain is stored|granary|place
a place where money is coined|mint|place
a place where fish are kept|aquarium|place
a place where historical records are kept|archives|place
a place for orphans|orphanage|place
a place where wine is made|winery|place
a book published after the author's death|posthumous|quality
a life story written by the person|autobiography|writing
a life story written by someone else|biography|writing
a book containing information on all subjects|encyclopedia|writing
a list of books used in a piece of work|bibliography|writing
a daily record of events|diary|writing
a poem of fourteen lines|sonnet|writing
words written on a tomb|epitaph|writing
a mournful poem|elegy|writing
a statement open to more than one meaning|ambiguous|quality
that which cannot be read|illegible|quality
that which cannot be heard|inaudible|quality
that which cannot be corrected|incorrigible|quality
that which cannot be avoided|inevitable|quality
that which cannot be satisfied|insatiable|quality
that which cannot be seen|invisible|quality
that which catches fire easily|inflammable|quality
that which can be carried easily|portable|quality
that which is fit to eat|edible|quality
that which lasts for a very short time|ephemeral|quality
that which cannot be conquered|invincible|quality
that which happens once a year|annual|time
that which happens every two years|biennial|time
a period of ten years|decade|time
a period of a hundred years|century|time
a period of a thousand years|millennium|time
an event that happens every hundred years|centenary|time
living both on land and in water|amphibian|animal
an animal that eats only plants|herbivore|animal
an animal that eats only flesh|carnivore|animal
an animal that eats both plants and flesh|omnivore|animal
an animal active at night|nocturnal|animal
a medicine that kills germs|antiseptic|medical
a medicine that causes loss of feeling|anaesthetic|medical
a medicine that counters poison|antidote|medical
a disease that spreads over a whole country or the world|pandemic|medical
a doctor who treats children|paediatrician|doctor
a doctor who treats heart disease|cardiologist|doctor
a doctor who treats eye disease|ophthalmologist|doctor
a doctor who treats skin disease|dermatologist|doctor
a doctor who treats animals|veterinarian|doctor
a doctor who treats mental illness|psychiatrist|doctor
marriage to one person at a time|monogamy|marriage
marriage to more than one person at a time|polygamy|marriage
marriage to two people illegally|bigamy|marriage
a remedy for all diseases|panacea|medical
to give up the throne|abdicate|act
to officially cancel a law|repeal|act
to send a criminal back to their own country|extradite|act
to free someone from blame|exonerate|act
one who pretends to be what they are not|hypocrite|person
a person who dies for a noble cause|martyr|person
a person who leaves their country to live in another|emigrant|person`);

export const SPELL = "accommodate accidentally achievement acknowledge acquaintance acquire address advertisement aggressive amateur analysis apparent appearance argument assassination attendance audience bachelor balance beautiful beginning believe benefit bureaucracy business calendar category cemetery changeable colleague commission committee competition conscience conscious convenience correspondence curiosity definitely dependent description desperate deceive difference disappear disappoint discipline dissatisfied efficient eligible embarrass entrepreneur environment exaggerate excellent existence experience fascinating fluorescent foreign friend fulfil government grammar grateful guarantee harass height hierarchy humorous immediate independent intelligence interruption jewellery knowledge leisure library lieutenant maintenance manoeuvre marriage millennium miscellaneous mischievous necessary neighbour noticeable occasion occurrence parallel perseverance possession privilege professional pronunciation psychology questionnaire receipt receive recommend reference relevant restaurant rhythm schedule separate successful surveillance temperature threshold tomorrow transferred truly unnecessary vacuum vengeance weird".split(" ");

/** sentence with ___ | answer */
export const PREPS = rows(`She is good ___ mathematics.|at|e
He has been absent ___ Monday.|since|e
We have lived here ___ ten years.|for|e
The book is lying ___ the table.|on|e
They arrived ___ the airport two hours early.|at|m
He is afraid ___ spiders.|of|e
I agree ___ you on this point.|with|e
She apologised ___ being late.|for|e
He is married ___ a doctor.|to|m
The train leaves ___ 6 pm.|at|e
My birthday is ___ March.|in|e
The meeting is ___ Friday.|on|e
She insisted ___ paying the bill.|on|m
He was accused ___ theft.|of|m
They succeeded ___ solving the puzzle.|in|m
I prefer tea ___ coffee.|to|m
He is senior ___ me by three years.|to|m
The cat jumped ___ the wall and landed on the other side.|over|e
She divided the cake ___ the four children.|among|m
The secret is ___ you and me.|between|e
He died ___ malaria.|of|h
This table is made ___ wood.|of|m
Butter is made ___ milk.|from|m
The river flows ___ the bridge.|under|e
He is interested ___ painting.|in|e
Please refrain ___ smoking here.|from|m
I am looking forward ___ meeting you.|to|m
She is capable ___ handling the project.|of|m
The minister was accompanied ___ his staff.|by|m
He deals ___ second-hand furniture.|in|h
This road leads ___ the market.|to|e
She congratulated him ___ his success.|on|m
The thief broke ___ the house at midnight.|into|m
I have no confidence ___ his promises.|in|m
He is blind ___ his son's faults.|to|h
They prevented us ___ entering the hall.|from|m
The ship sailed ___ the ocean to Africa.|across|m
He is not ashamed ___ his past.|of|m
The teacher was angry ___ the boy for lying.|with|m
Children under five are exempt ___ paying the fare.|from|h
This rule applies ___ all employees.|to|m
She was born ___ a small village.|in|e
The shop is open ___ 9 am to 8 pm.|from|e
We must finish the work ___ tomorrow evening.|by|m
He takes ___ his grandfather in looks.|after|h
Trust ___ yourself and keep going.|in|m
I am tired ___ hearing the same excuse.|of|m
She is fond ___ music.|of|e
He is suffering ___ a severe cold.|from|e
The answer depends ___ the question.|on|e
They laughed ___ his joke.|at|e
The police are looking ___ the missing child.|for|e
A good diet is essential ___ good health.|for|m
He was deprived ___ his rights.|of|h
The company specialises ___ medical equipment.|in|h
I ran ___ an old friend at the station.|into|m
He objected ___ the new timetable.|to|m
She is allergic ___ dust.|to|m
There is no substitute ___ hard work.|for|m
The judge was sympathetic ___ the victim.|to|h
You should abide ___ the rules.|by|m
He is famous ___ his paintings.|for|e
The picture hangs ___ the fireplace.|above|e
The child hid ___ the curtain.|behind|e
We walked ___ the river bank for an hour.|along|m
He threw a stone ___ the dog.|at|m
Your views are similar ___ mine.|to|m
She was dressed ___ white.|in|m
He was found guilty ___ murder.|of|m
We are short ___ staff this week.|of|h
The house belongs ___ my uncle.|to|e
He is jealous ___ his brother's success.|of|m
I was surprised ___ his behaviour.|at|m
She warned him ___ the danger.|of|m
They are aware ___ the risk.|of|m
He has been working here ___ 2019.|since|e
The price has risen ___ ten per cent.|by|h
We go to school ___ bus.|by|e
The manager is ___ leave today.|on|m
She paid ___ the meal.|for|e
Milk is rich ___ calcium.|in|m
He is indifferent ___ criticism.|to|h
The doctor cured him ___ the disease.|of|h
Please listen ___ what I am saying.|to|e
He is ignorant ___ the facts.|of|h
The two sisters differ ___ each other in temperament.|from|h
We were stuck ___ a traffic jam.|in|e
She is popular ___ her students.|with|m
The bank is ___ the post office and the library.|between|e
He congratulated himself ___ his narrow escape.|on|h
I bought this ___ five hundred rupees.|for|e
She looked ___ the window at the rain.|through|m
Compare this copy ___ the original.|with|h
He is accustomed ___ cold weather.|to|h
The soldiers fought ___ the enemy bravely.|against|e
Beware ___ pickpockets.|of|e
The garden is full ___ flowers.|of|e
He is entitled ___ a refund.|to|h
We are proud ___ our team.|of|e
The plane flew ___ the clouds.|above|m
She resigned ___ her job last week.|from|m
They complained ___ the noise to the landlord.|about|m
He leaned ___ the wall.|against|m
The report consists ___ three parts.|of|m
I shall return ___ an hour.|in|m`);

export const ARTICLES = rows(`He is ___ honest man.|an|m
She is studying at ___ university in Delhi.|a|m
I waited for ___ hour at the station.|an|m
___ sun rises in the east.|The|e
He plays ___ guitar beautifully.|the|m
She bought ___ umbrella yesterday.|an|e
Mount Everest is ___ highest mountain in the world.|the|e
He is ___ European by birth.|a|h
My brother wants to be ___ engineer.|an|e
We saw ___ one-eyed pirate in the film.|a|h
She has ___ MBA from a good college.|an|h
___ Ganga is a holy river.|The|m
He goes to ___ gym every day.|the|m
Gold is ___ precious metal.|a|e
He is ___ heir to a large fortune.|an|h
I read ___ interesting story last night.|an|e
___ rich should help the poor.|The|m
She is ___ best singer in the class.|the|e
There is ___ useful book on the shelf.|a|m
He gave me ___ X-ray report.|an|h
We had lunch at ___ hotel near the lake.|a|e
___ earth moves round the sun.|The|e
It was ___ unique experience.|a|m
He took ___ apple from the basket.|an|e
This is ___ same pen that I lost.|the|m
She is ___ FBI agent in the series.|an|h
He is ___ MP from Kerala.|an|h
I need ___ hammer to fix this.|a|e
___ Himalayas protect India from cold winds.|The|m
That was ___ awful mistake.|an|e
He bought ___ one-way ticket.|a|h
She wore ___ uniform to work.|a|m
Let us go to ___ cinema tonight.|the|m
He is ___ only child of his parents.|the|m
A cat is ___ animal.|an|e
Neil Armstrong was ___ first man on the moon.|the|e
I saw ___ elephant at the zoo.|an|e
He is ___ untidy boy.|an|e
She told me ___ humorous story.|a|m
___ Taj Mahal is in Agra.|The|e
He works as ___ usher in a theatre.|an|h
It takes ___ hour and a half by train.|an|m
This is ___ house where I was born.|the|m
She adopted ___ orphan.|an|e
We need ___ eight-seater car.|an|h
He made ___ urgent phone call.|an|m
She is ___ intelligent girl.|an|e
The robbers stole ___ expensive watch.|an|e
___ Bible is a sacred book.|The|m
I met ___ old friend at the market.|an|e
He lives in ___ apartment on the third floor.|an|e
There was ___ eclipse last week.|an|m
She joined ___ NGO after college.|an|h
Please pass me ___ salt on your side of the table.|the|m
He is ___ taller of the two brothers.|the|h
You have made ___ error in line three.|an|e
He won ___ award for bravery.|an|e
They travelled across ___ Sahara desert.|the|m
It was ___ honour to meet you.|an|m
She wrote ___ essay on pollution.|an|e
Put it in ___ envelope and post it.|an|e
He used ___ yellow pencil.|a|e
___ more you read, the more you learn.|The|h
She has ___ eye for detail.|an|m
He is ___ LLB student.|an|h
We watched ___ hour-long film.|an|m
I would like ___ glass of water.|a|e
He is ___ university topper.|a|h
She is in ___ hurry.|a|e
There is ___ inkpot on the desk.|an|m
What ___ beautiful garden this is!|a|m
What ___ idea!|an|m
He was hit by ___ umbrella-shaped object.|an|h
I will see you in ___ evening.|the|m
Copper is ___ useful metal.|a|m
Honesty is ___ best policy.|the|e
___ French are known for their cuisine.|The|h
He has ___ ewe and two lambs on his farm.|a|h
She drew ___ octagon on the board.|an|m
The hall can hold ___ hundred people.|a|m
They stayed in ___ igloo.|an|e
He opened ___ account at the bank.|an|e
She ate ___ orange after lunch.|an|e
It is ___ open secret.|an|m
He is ___ one-man army.|a|h
I have ___ headache.|a|e
We heard ___ explosion at midnight.|an|m
This is ___ worst film I have ever seen.|the|e
He carried ___ axe on his shoulder.|an|e
She is ___ HR manager.|an|h
He has ___ unusual hobby.|an|m
We crossed ___ Pacific Ocean by ship.|the|m
Rohan is ___ honorary member of the club.|an|h
The baby slept for ___ hour.|an|m
It was ___ historic moment.|a|m
He gave ___ one-hour lecture.|a|h
She has ___ allergy to nuts.|an|m
They sell cloth by ___ metre.|the|h
He is learning to play ___ violin.|the|m
That is ___ awkward question.|an|e
You should take ___ aspirin.|an|m
I saw ___ UFO in my dream.|a|h
She is ___ MA in English.|an|h`);

/** pair of options | sentence | answer */
export const CONFUSED = rows(`affect/effect|The medicine had no ___ on him.|effect
affect/effect|Lack of sleep will ___ your health.|affect
accept/except|Please ___ my apology.|accept
accept/except|Everyone came ___ Ravi.|except
advice/advise|I ___ you to see a doctor.|advise
advice/advise|She gave me good ___.|advice
lose/loose|Do not ___ your temper.|lose
lose/loose|These trousers are too ___.|loose
principal/principle|He is a man of ___.|principle
principal/principle|The ___ addressed the students.|principal
stationary/stationery|The bus was ___ at the signal.|stationary
stationary/stationery|Buy pens from the ___ shop.|stationery
complement/compliment|She paid him a ___ on his speech.|compliment
complement/compliment|This sauce will ___ the dish well.|complement
desert/dessert|We had ice cream for ___.|dessert
desert/dessert|Camels live in the ___.|desert
its/it's|The dog wagged ___ tail.|its
its/it's|___ going to rain today.|It's
their/there|The children lost ___ way.|their
their/there|Put the box over ___.|there
quiet/quite|Keep ___ in the library.|quiet
quiet/quite|The film was ___ good.|quite
weather/whether|I do not know ___ he will come.|whether
weather/whether|The ___ is pleasant today.|weather
than/then|She is taller ___ me.|than
than/then|Finish your work, ___ go out.|then
council/counsel|The lawyer gave him wise ___.|counsel
council/counsel|The town ___ met on Monday.|council
coarse/course|She joined a computer ___.|course
coarse/course|The cloth feels ___.|coarse
eminent/imminent|He is an ___ scientist.|eminent
eminent/imminent|A storm is ___.|imminent
farther/further|I need ___ information.|further
farther/further|My house is ___ from here than yours.|farther
fewer/less|There are ___ students today.|fewer
fewer/less|Use ___ sugar in your tea.|less
historic/historical|The signing of the treaty was a ___ event.|historic
historic/historical|She writes ___ novels.|historical
illicit/elicit|The police seized ___ goods.|illicit
illicit/elicit|He failed to ___ a reply.|elicit
personal/personnel|This is a ___ matter.|personal
personal/personnel|Army ___ helped the flood victims.|personnel
precede/proceed|Lightning ___ thunder.|precedes
precede/proceed|Please ___ to gate number four.|proceed
raise/rise|Prices ___ every year.|rise
raise/rise|___ your hand if you know the answer.|Raise
lay/lie|I want to ___ down for a while.|lie
lay/lie|Please ___ the books on the table.|lay
sight/site|The building ___ is muddy.|site
sight/site|The Taj Mahal is a beautiful ___.|sight
waist/waste|Do not ___ water.|waste
waist/waste|He tied a belt round his ___.|waist
berth/birth|She gave ___ to twins.|birth
berth/birth|He reserved a lower ___ on the train.|berth
brake/break|Press the ___ to stop the car.|brake
brake/break|Let us take a short ___.|break
cite/site|Always ___ your sources.|cite
cite/site|The camp ___ is near the river.|site
corps/corpse|He joined the medical ___.|corps
corps/corpse|The police found a ___ in the river.|corpse
device/devise|We must ___ a new plan.|devise
device/devise|This ___ measures heat.|device
discreet/discrete|She was ___ and told no one.|discreet
discreet/discrete|The data falls into three ___ groups.|discrete
flair/flare|He has a ___ for languages.|flair
flair/flare|The ship fired a ___ to call for help.|flare
gait/gate|The old man walks with a slow ___.|gait
gait/gate|Shut the ___ behind you.|gate
hoard/horde|A ___ of fans surrounded the star.|horde
hoard/horde|They found a ___ of gold coins.|hoard
ingenious/ingenuous|She found an ___ solution to the puzzle.|ingenious
ingenious/ingenuous|The child's ___ smile won everyone over.|ingenuous
moral/morale|The win lifted the team's ___.|morale
moral/morale|The story has a ___.|moral
peace/piece|Give me a ___ of paper.|piece
peace/piece|The two countries live in ___.|peace
pray/prey|The hawk swooped on its ___.|prey
pray/prey|They ___ every morning.|pray
prescribe/proscribe|The doctor will ___ some medicine.|prescribe
prescribe/proscribe|The law ___ the sale of such weapons.|proscribes
role/roll|She played the ___ of a queen.|role
role/roll|Call out the ___ numbers.|roll
root/route|This is the shortest ___ to school.|route
root/route|The ___ of the tree is deep.|root
sole/soul|There was not a ___ on the road.|soul
sole/soul|He was the ___ survivor.|sole
story/storey|They live on the top ___.|storey
story/storey|Grandmother told us a ___.|story
throne/thrown|The king sat on his ___.|throne
throne/thrown|The ball was ___ too far.|thrown
vain/vein|All his efforts were in ___.|vain
vain/vein|The nurse could not find a ___.|vein
wander/wonder|They ___ through the forest for hours.|wandered
wander/wonder|I ___ why he did not call.|wonder
bear/bare|He walked on ___ feet.|bare
bear/bare|I cannot ___ this noise.|bear
beside/besides|Come and sit ___ me.|beside
beside/besides|___ English, she speaks French.|Besides
economic/economical|A small car is more ___ to run.|economical
economic/economical|The country faces an ___ crisis.|economic
industrial/industrious|He is an ___ worker who never rests.|industrious
industrial/industrious|Pune is an ___ city.|industrial
practice/practise|You must ___ every day.|practise
practice/practise|The doctor has a large ___.|practice
sensible/sensitive|Her skin is ___ to sunlight.|sensitive
sensible/sensitive|Saving money is a ___ habit.|sensible`);

export const PHRASAL = rows(`call off|cancel|The match was ___ because of rain.|called off
give up|stop trying|Do not ___ so easily; try once more.|give up
look after|take care of|A nurse will ___ the patient.|look after
put off|postpone|The meeting was ___ until Monday.|put off
turn down|reject|She ___ the job offer because of the low pay.|turned down
break down|stop working|Our car ___ on the highway.|broke down
bring up|raise a child|She was ___ by her grandparents.|brought up
carry on|continue|Please ___ with your work.|carry on
carry out|perform|The team will ___ the experiment tomorrow.|carry out
come across|find by chance|I ___ an old photograph while cleaning.|came across
cut down on|reduce|The doctor told him to ___ salt.|cut down on
do away with|abolish|The school decided to ___ uniforms.|do away with
fall out|quarrel|The two friends ___ over money.|fell out
get along with|have a good relationship with|She finds it easy to ___ her colleagues.|get along with
get over|recover from|It took him weeks to ___ the flu.|get over
give in|surrender|After a long argument he finally ___.|gave in
go through|experience|They had to ___ a difficult time.|go through
hold on|wait|Please ___ while I check your file.|hold on
keep up with|move at the same speed as|I cannot ___ you if you walk so fast.|keep up with
let down|disappoint|I trusted you, but you ___ me ___.|let … down
look down on|consider inferior|Never ___ people who earn less.|look down on
look into|investigate|The police will ___ the matter.|look into
look up to|respect|Children often ___ their teachers.|look up to
make out|understand or see with difficulty|I could not ___ his handwriting.|make out
make up|invent|He ___ an excuse for being late.|made up
pass away|die|Her grandfather ___ last winter.|passed away
pick up|collect|I will ___ you ___ from the station at six.|pick … up
put out|extinguish|Firefighters ___ the fire within an hour.|put out
put up with|tolerate|I cannot ___ this noise any longer.|put up with
run out of|have no more of|We have ___ milk.|run out of
set up|establish|They ___ a small business in 2015.|set up
take after|resemble|The baby ___ his mother.|takes after
take off|leave the ground|The plane ___ on time.|took off
take over|gain control of|A larger firm will ___ the company.|take over
turn up|arrive|Only ten people ___ for the event.|turned up
work out|solve|I could not ___ the last sum.|work out
back out|withdraw from a promise|He agreed to help but later ___.|backed out
blow up|explode|The old bridge was ___ by the army.|blown up
drop out|leave before finishing|He ___ of college in his second year.|dropped out
point out|draw attention to|The teacher ___ my mistakes.|pointed out
show off|display to impress others|He bought the car just to ___.|show off
stand by|support|True friends ___ you in trouble.|stand by
talk into|persuade to do|She ___ me ___ joining the club.|talked … into
wear out|use until no longer useful|These shoes will ___ quickly.|wear out
brush up on|improve one's knowledge of|I must ___ my French before the trip.|brush up on
catch up with|reach someone ahead|Run fast and you will ___ them.|catch up with
figure out|understand by thinking|We cannot ___ how the lock works.|figure out
hand over|give control to|The captain ___ the ship to the new crew.|handed over
lay off|dismiss from work|The factory had to ___ fifty workers.|lay off
rule out|exclude as impossible|The doctor ___ any serious illness.|ruled out
see off|say goodbye to a traveller|We went to the airport to ___ him ___.|see … off
stand for|represent|What do these letters ___?|stand for`);

/** sentence | right word | three wrong words | level */
export const COMPLETION = rows(`Although the task looked simple, it turned out to be quite ___.|complicated|easy,brief,pleasant|e
The speaker's voice was so soft that it was almost ___.|inaudible|deafening,visible,musical|m
Because he had saved regularly, he faced the emergency with ___.|confidence|panic,regret,envy|e
Her ___ remarks hurt many people who expected kindness.|harsh|gentle,generous,polite|e
The desert is so ___ that few plants survive there.|arid|humid,fertile,crowded|m
The judge must remain ___ and favour neither side.|neutral|partial,angry,careless|e
His ___ for travel took him to forty countries.|passion|dislike,fear,neglect|e
The old bridge was declared ___ and closed to traffic.|unsafe|modern,popular,empty|e
The company's profits ___, so it had to close two offices.|declined|soared,doubled,settled|e
Vaccines help to ___ the spread of disease.|curb|promote,ignore,celebrate|m
The witness gave a ___ account, leaving out no detail.|thorough|vague,hasty,partial|m
Despite his fame, he remained ___ and spoke to everyone politely.|humble|arrogant,wealthy,nervous|e
The committee reached a ___ after three hours of debate.|consensus|quarrel,delay,rumour|m
Her handwriting was so poor that the note was ___.|illegible|elegant,famous,valid|m
The scientist's theory was ___ by new evidence.|disproved|invented,borrowed,painted|m
Plants ___ in this valley because of its rich soil.|thrive|perish,migrate,retreat|m
He is too ___ to admit that he made a mistake.|proud|honest,humble,sincere|e
The new law aims to ___ small businesses with cheaper loans.|assist|burden,punish,confuse|e
Heavy fog reduced ___ to a few metres.|visibility|temperature,distance,noise|e
The teacher's ___ explanation cleared all our doubts.|lucid|confusing,lengthy,dull|m
The actor's ___ performance drew loud applause.|brilliant|mediocre,silent,absent|e
Water is a ___ resource and should not be wasted.|precious|limitless,worthless,harmful|e
The two reports are ___; they contradict each other on every point.|inconsistent|identical,brief,printed|m
The medicine gave only ___ relief, and the pain soon returned.|temporary|permanent,complete,cheap|e
Such ___ behaviour is unacceptable in a professional office.|rude|courteous,punctual,quiet|e
The mountain path was ___, so the climbers moved with great care.|treacherous|smooth,familiar,short|m
The museum has a ___ collection of over a million objects.|vast|scanty,private,recent|e
He was ___ from the team for breaking the rules.|expelled|promoted,welcomed,chosen|e
The manager is known for her ___; she never misses a deadline.|punctuality|laziness,generosity,humour|e
The evidence was ___, so the accused was set free.|insufficient|overwhelming,convincing,abundant|m
The city's population has ___ rapidly, putting pressure on housing.|grown|fallen,slept,rested|e
He spoke with such ___ that everyone believed him.|conviction|hesitation,doubt,confusion|m
An ___ person can easily adjust to new surroundings.|adaptable|obstinate,anxious,idle|m
The government has ___ a ban on single-use plastic.|imposed|enjoyed,forgotten,painted|e
Her ___ nature makes her popular at parties.|sociable|withdrawn,gloomy,hostile|e
The company offers ___ working hours to help parents.|flexible|rigid,endless,unpaid|e
A small ___ in the calculation led to a wrong result.|error|success,honour,reward|e
The story was so ___ that I could not put the book down.|gripping|tedious,predictable,dull|m
We should ___ energy by switching off lights.|conserve|waste,import,display|e
The peace talks ___ when both sides refused to compromise.|collapsed|succeeded,began,improved|m
He showed great ___ by returning the lost wallet.|integrity|greed,cunning,cowardice|m
The drug is still ___ and has not been approved for sale.|experimental|ancient,popular,harmless|m
The room was so ___ that we could hear a clock ticking.|silent|crowded,noisy,bright|e
Critics praised the ___ of the design: nothing in it was unnecessary.|simplicity|clutter,expense,size|m
His ___ to detail makes him an excellent editor.|attention|objection,resistance,indifference|e
Workers demanded better pay and safer ___.|conditions|punishments,rumours,festivals|e
The flood caused ___ damage to crops across the state.|extensive|negligible,imaginary,useful|m
The dog's ___ to its owner was touching.|loyalty|hostility,cruelty,envy|e
She has a ___ memory and never forgets a face.|remarkable|faulty,poor,brief|e
We need a ___ solution, not one that fails after a month.|lasting|hurried,costly,fragile|m
The instructions were ___, and most users made mistakes.|ambiguous|precise,helpful,clear|m
His sudden ___ surprised colleagues who expected him to stay for years.|resignation|promotion,arrival,victory|m
The plan was ___ because it ignored the available budget.|impractical|realistic,economical,sound|m
Doctors ___ that adults sleep at least seven hours.|recommend|forbid,regret,deny|e
Exports ___ after the tax was removed, rising by 30 per cent.|surged|dropped,stalled,vanished|m
Her ___ in the face of danger saved the children.|courage|panic,delay,silence|e
The old customs are slowly ___ as young people move to cities.|disappearing|flourishing,beginning,spreading|e
The artist ___ inspiration from village life.|draws|hides,loses,denies|e
He is ___ to criticism and becomes upset at the smallest remark.|sensitive|immune,deaf,used|m
The bank ___ his loan request because of his poor credit record.|denied|granted,welcomed,praised|e
Their friendship ___ even after they moved to different countries.|endured|ended,faded,failed|m
The speech was ___ with jokes, which kept the audience amused.|peppered|burdened,wasted,emptied|h
The new evidence ___ the detective's suspicions.|confirmed|removed,insulted,postponed|e
His ___ lifestyle left him with no savings.|extravagant|frugal,simple,healthy|m
The minister gave an ___ answer that avoided the real question.|evasive|honest,direct,exact|h
The machine is ___; it will stop working if a single part fails.|delicate|indestructible,heavy,ancient|m
A leader must be ___ and take responsibility for failure.|accountable|absent,secretive,timid|m
The scholar's ___ work changed how we understand history.|pioneering|copied,careless,forgotten|h
The soup was ___, with hardly any taste at all.|bland|spicy,delicious,fresh|m
The refugees were given ___ in a nearby school.|shelter|punishment,employment,transport|e
The two companies ___ to form the largest airline in the region.|merged|separated,quarrelled,closed|m
He was ___ by the long journey and slept for ten hours.|exhausted|refreshed,amused,delighted|e
The rumour was completely ___; there was no truth in it.|baseless|accurate,proven,official|m
Farmers prayed for rain during the long ___.|drought|harvest,festival,flood|e
The teacher's ___ encouraged shy students to speak.|patience|anger,absence,sarcasm|e
It is ___ to wear a helmet while riding a motorcycle.|compulsory|foolish,rare,illegal|e
The new phone is ___ in design but poor in performance.|attractive|hideous,clumsy,ordinary|e
Her promotion was ___ after ten years of excellent work.|deserved|unfair,accidental,sudden|e
The explorers were ___ by the lack of food and turned back.|discouraged|excited,rewarded,entertained|m
The lawyer presented a ___ argument that no one could answer.|compelling|weak,childish,confused|h
The factory was fined for ___ waste into the river.|discharging|cleaning,recycling,measuring|m
His account of events was ___ with the camera footage.|consistent|annoyed,crowded,decorated|m
The child was ___ about the dark and refused to sleep alone.|anxious|curious,confident,careless|e
We were ___ by the kindness of complete strangers.|moved|insulted,bored,punished|m
Without ___, even talented players cannot improve.|practice|luck,noise,applause|e
The government must ___ the root cause of poverty, not just its effects.|address|hide,admire,increase|m
Her ___ knowledge of plants amazed the botanists.|profound|shallow,false,borrowed|h
The contract became ___ once both parties had signed it.|binding|optional,torn,invisible|h
The noise from the street was a constant ___ to the students.|distraction|comfort,reward,lesson|e
The team ___ its defeat to poor preparation.|attributed|awarded,refused,promised|h
The island is ___ only by boat.|accessible|forbidden,visible,famous|m
Social media can ___ false news within minutes.|spread|prevent,verify,erase|e
The old man lived a ___ life, far from the city crowds.|secluded|public,busy,glamorous|h
A ___ of errors led to the crash, not a single mistake.|series|lack,fear,shortage|m
The students were ___ to learn that the exam had been cancelled.|relieved|furious,terrified,jealous|e
The medicine should be taken only when ___.|necessary|sold,broken,forgotten|e
Critics called the film ___ because it copied an older one scene by scene.|unoriginal|inventive,daring,fresh|h
The new policy was met with ___ protests across the country.|widespread|invisible,joyful,private|m
The surgeon's hands must be ___ at all times.|steady|shaky,idle,cold|e
The data must be ___ before it is published, as errors are common.|verified|ignored,hidden,guessed|m`);

/** relation: C contrast, R reason, T time/until, I condition | first clause | second clause */
export const CLAUSES = rows(`C|he was tired|he finished the race
C|the shoes were costly|she bought two pairs
C|it was raining heavily|the match went on
C|he had studied hard|he failed the test
C|the room was small|it felt comfortable
C|she was late|nobody complained
C|the car is old|it runs well
C|he is rich|he lives simply
C|the food was cold|everyone enjoyed it
C|they lost the match|they were cheerful
R|the road was flooded|the bus took a longer route
R|she had a fever|she stayed at home
R|the shop was closed|we returned without milk
R|he lost his ticket|he could not enter the hall
R|the battery was dead|the phone would not start
R|the exam was near|they studied every night
R|the river was polluted|the fish died
R|he spoke clearly|everyone understood him
R|the tyre burst|the car stopped
R|the price fell|more people bought the product
I|you work hard|you will pass
I|it rains tomorrow|we will cancel the picnic
I|you heat ice|it melts
I|she calls|tell her I am out
I|the alarm rings|leave the building
I|you miss the bus|take a taxi
I|he apologises|I will forgive him
I|you save money now|you can travel later
I|the shop is open|buy some bread
I|you press this button|the machine stops
T|the guests had left|we cleaned the house
T|the film ended|the lights came on
T|she finished her work|she went for a walk
T|the sun had set|the birds returned to their nests
T|he retired|he took up gardening
T|the rain stopped|the children ran outside
T|I had eaten|I washed the dishes
T|the bell rang|the students went home`);

export const PARAS = `The honeybee visits dozens of flowers in a single trip.|At each flower it sips a little nectar and stores it in a special stomach.|While it feeds, grains of pollen stick to its hairy body.|These grains rub off on the next flower it visits.|In this way the bee helps plants to produce seeds.
Early humans had no way to store food for long.|They therefore had to hunt or gather almost every day.|The discovery of salting changed this pattern.|Meat rubbed with salt could now last for many weeks.|As a result, people could settle in one place through the winter.
Raman wanted to open a small bakery in his town.|He first spent a year working in a large hotel kitchen.|There he learned how to manage time, staff and costs.|With these skills and some savings, he rented a shop.|Today his bakery employs twelve people.
A glacier begins as a thick layer of snow.|Each year new snow falls on top of the old.|The weight of these layers presses the lower snow into ice.|When the ice becomes heavy enough, it starts to slide downhill.|This slow movement can carve deep valleys over thousands of years.
Many offices once relied on printed letters.|A single reply could take a week to arrive.|Email removed this delay almost completely.|However, it also filled inboxes with needless messages.|Workers now spend much of the day simply sorting them.
Meera noticed smoke rising from the house next door.|She immediately called the fire brigade.|While waiting, she knocked loudly to wake the family.|They escaped through the back door just in time.|The next day they thanked her for her quick thinking.
The potato first grew in the mountains of South America.|Spanish sailors carried it to Europe in the sixteenth century.|At first Europeans distrusted the strange plant.|Later, famines forced them to give it a try.|It soon became one of the most common foods on the continent.
Sleep is not a waste of time.|During it the brain sorts the day's memories.|It keeps the useful ones and drops the rest.|A person who sleeps too little misses this process.|That is why tired students often forget what they studied.
The city decided to build a new metro line.|Engineers first studied the soil along the route.|They found that one section was too soft for a tunnel.|This section was therefore moved above the ground.|The line finally opened two years behind schedule.
A desert plant must survive with very little water.|Its roots often spread wide just below the surface.|When rain falls, they absorb it within hours.|The water is then stored in a thick stem.|This store keeps the plant alive until the next shower.
Anil found an old camera in his grandfather's trunk.|He took it to a repair shop the same evening.|The mechanic cleaned the lens and replaced a spring.|To everyone's surprise, it worked perfectly.|Anil now uses it to photograph the old parts of his city.
Paper was invented in China about two thousand years ago.|For centuries the method was kept secret.|It later spread to the Arab world through trade.|From there it reached Europe.|Cheap paper then made printed books possible.
Our school started a small vegetable garden last year.|Students first cleared the stones behind the library.|They then planted tomatoes, beans and spinach.|Within three months the first crop was ready.|The vegetables are now used in the school kitchen.
Sound needs a material to travel through.|In air, it moves by making tiny particles vibrate.|These vibrations pass from one particle to the next.|In space there are almost no particles at all.|That is why an explosion there would be silent.
The company launched its first product in a hurry.|Customers soon reported that it broke within days.|The managers decided to recall every unit.|This decision cost them a great deal of money.|It also earned them a reputation for honesty.
Whales were once hunted for their oil.|The oil was used to light lamps in homes and streets.|Hunting became so heavy that some species almost vanished.|In time, cheaper fuels replaced whale oil.|Laws were later passed to protect the remaining animals.
Leela had always been afraid of deep water.|Her friends persuaded her to join a beginners' class.|For the first week she would not let go of the rail.|Slowly she learned to float and then to swim.|By the end of summer she could cross the pool alone.
A volcano is an opening in the earth's surface.|Below it lies hot, melted rock called magma.|Pressure from gases pushes this magma upwards.|When the pressure is too great, it bursts out.|Once outside, the melted rock is known as lava.
Money was not always made of metal or paper.|People once exchanged goods directly with one another.|This system failed when one side did not want what the other offered.|Shells and salt were then used as a common measure of value.|Coins finally solved the problem because they lasted and were easy to carry.
The old clock tower had stopped working years ago.|The town council had no money to repair it.|A retired watchmaker offered to do the job for free.|He worked on it every weekend for six months.|Last Sunday the bells rang again for the first time.
Trees cool a city in two ways.|First, their leaves block sunlight from reaching the road.|Second, they release water vapour into the air.|This vapour lowers the temperature around them.|Streets lined with trees can therefore be several degrees cooler.
The first bicycles had no pedals.|Riders pushed themselves along with their feet.|Pedals were later fixed to the front wheel.|This made riding faster but also dangerous.|The modern chain drive finally made the bicycle safe.
Farah applied for a job at a news channel.|The editor asked her to write a report in one hour.|She chose to write about traffic outside the building.|The simple report impressed everyone with its detail.|She was offered the position that very day.
Some birds fly thousands of kilometres every winter.|They leave because food becomes hard to find in the cold.|They steer by the sun, the stars and the earth's magnetic field.|Many stop at the same lakes year after year.|When spring returns, they make the long journey back.
Tea was discovered almost by accident, according to a legend.|A Chinese emperor was boiling water under a tree.|A few leaves drifted into the pot.|He liked the smell and decided to taste the liquid.|From that day it became his favourite drink.
Regular exercise does more than build muscles.|It also makes the heart stronger.|A stronger heart pumps more blood with each beat.|It therefore needs to beat fewer times each minute.|This is why athletes often have a slow resting pulse.
The library had fewer visitors every year.|The new librarian decided to try something different.|She turned one room into a quiet space for group study.|She also arranged talks by local writers.|Within months the reading hall was full again.`.split("\n").map((p) => p.split("|"));
