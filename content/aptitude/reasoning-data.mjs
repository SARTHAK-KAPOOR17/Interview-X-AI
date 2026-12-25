const rows = (s) => s.trim().split("\n").map((l) => l.split("|"));
/** statement | conclusion that follows ×2 | conclusion that does not follow ×2 */
export const CONCLUSIONS = rows(`All members of the club must pay a yearly fee. Rina is a member of the club.|Rina must pay a yearly fee.|At least one person must pay a yearly fee.|Only Rina pays the fee.|The fee is very high.
The library is closed on every public holiday. Friday is a public holiday.|The library will be closed on Friday.|The library is closed on at least one day this week.|The library is open on all other days.|Most people do not read on holidays.
Every shop on Park Street sells either shoes or bags, but not both. Leo's shop is on Park Street and does not sell bags.|Leo's shop sells shoes.|No shop on Park Street sells both shoes and bags.|Leo's shoes are cheap.|Most shops on Park Street sell shoes.
In 2023 the company sold 400 bicycles. In 2024 it sold 520.|The company sold more bicycles in 2024 than in 2023.|Sales rose by 120 bicycles.|The company's profit rose in 2024.|The company will sell more bicycles in 2025.
No student who misses the test can receive a certificate. Imran received a certificate.|Imran did not miss the test.|Anyone who missed the test has no certificate.|Imran scored the highest marks.|Everyone who took the test received a certificate.
The new road has cut the journey from Alpur to Benton from two hours to one hour.|The journey is shorter than before.|The journey now takes half the earlier time.|The road was expensive to build.|More people now live in Benton.
Only employees with five years of service can apply for the loan. Tara has applied and her application is valid.|Tara has at least five years of service.|An employee with two years of service cannot apply.|Tara will certainly get the loan.|Tara needs money for a house.
The museum had 900 visitors on Saturday and 600 on Sunday. It was closed on Monday.|More people visited on Saturday than on Sunday.|The museum had 1500 visitors over the weekend.|The museum is always closed on Mondays.|People dislike visiting museums on Sundays.
Whenever the alarm rings, the guard checks the gate. The alarm rang twice last night.|The guard checked the gate last night.|The guard checked the gate for each alarm.|Someone tried to break in last night.|The guard checks the gate only when the alarm rings.
All the plants in this room need sunlight. The fern is in this room.|The fern needs sunlight.|A plant that needs no sunlight is not in this room.|The fern is dying.|All plants everywhere need sunlight.
Three of the five judges voted for the plan, and the rest voted against it.|Two judges voted against the plan.|A majority of the judges supported the plan.|The two other judges disliked each other.|The plan was the best one offered.
Meera is taller than Jaya, and Jaya is taller than Sita.|Meera is taller than Sita.|Sita is the shortest of the three.|Meera is the oldest of the three.|Meera is very tall.
The bus fare rose from 20 to 25 rupees, while the train fare stayed at 30 rupees.|The bus is still cheaper than the train.|The bus fare increased by one-fourth.|More people will now take the train.|The bus service has improved.
Some of the doctors at the clinic speak French. All the doctors at the clinic speak English.|Some doctors at the clinic speak both French and English.|Every doctor who speaks French at the clinic also speaks English.|Most of the doctors speak French.|Patients at the clinic come from France.
A survey of 1000 homes in the city found that 700 had a computer.|Most of the homes surveyed had a computer.|Three hundred of the homes surveyed had no computer.|Every rich home had a computer.|Exactly 70% of homes in every city have a computer.
If the temperature falls below zero, the pipe freezes. The pipe has not frozen.|The temperature has not fallen below zero.|Whenever the pipe is not frozen, it is zero degrees or warmer.|The pipe is new.|The temperature is above ten degrees.
The team won its first match, lost its second and drew its third.|The team did not win every match.|The team has played at least three matches.|The team will win its fourth match.|The second opponent was the strongest.
Every book on the top shelf is a novel. No novel in this room is in Hindi.|No book on the top shelf is in Hindi.|A Hindi book in this room is not on the top shelf.|All novels are on the top shelf.|There are no Hindi books in the room.
Karim's shop opens at 9 a.m., an hour after Lata's and an hour before Nitin's.|Lata's shop opens at 8 a.m.|Nitin's shop opens last of the three.|Nitin's shop closes last.|Lata's shop earns the most.
Production fell in each of the last four months, although the number of workers did not change.|Production is lower now than it was four months ago.|Output per worker has fallen.|The workers are on strike.|The factory will soon close.
A ticket is needed to enter the hall. Children under five do not need a ticket. Everyone in the hall has a ticket.|No child without a ticket is in the hall.|Every adult in the hall has a ticket.|There are no children in the hall.|All the tickets have been sold.
Half the seats on the plane were empty, and 90 passengers were on board.|The plane has 180 seats.|There were 90 empty seats.|The airline lost money on this flight.|The flight was cancelled the day before.
Anyone who works on Sunday gets Wednesday off. Salim worked on Sunday but Rohit did not.|Salim gets Wednesday off.|At least one person gets Wednesday off.|Rohit must work on Wednesday.|Salim likes working on Sundays.
The tallest building in the town has twelve floors. The hotel has ten floors.|The hotel is not the tallest building in the town.|There is a building in the town with more floors than the hotel.|The hotel is the second tallest building.|The tallest building is an office.
Of the 60 people who took the course, 45 found a job within three months.|Three-quarters of the people found a job within three months.|Fifteen people did not find a job within three months.|The course was the only reason they found jobs.|The other fifteen people never found a job.
Either the train is late or the clock is wrong. The clock is right.|The train is late.|If the train is on time, the clock is wrong.|The train is always late.|The clock was repaired today.`);

/** statement | assumption that is implicit ×2 | assumption that is not implicit ×2 */
export const ASSUMPTIONS = rows(`"Use our app to learn a language in just ten minutes a day." – An advertisement|Some people want to learn a language.|People can learn something useful in ten minutes a day.|Everyone already uses the app.|Language classes are of no use.
The school has asked parents to check their children's homework every evening.|Parents are able to check homework.|Checking by parents will help the children.|Teachers do not check homework at all.|All children dislike homework.
"Please switch off your phone during the film." – A notice in a cinema|People carry phones to the cinema.|A ringing phone disturbs others.|All phones ring during films.|People come to the cinema to use phones.
The bank has decided to stay open until 7 p.m. to help people who work during the day.|Some customers cannot come during normal hours.|Customers will use the longer hours.|All customers work during the day.|Other banks close at noon.
"Book your seats early to avoid disappointment." – A theatre poster|The seats may sell out.|Some people want to see the show.|The show is free.|Everyone books late.
The city plans to plant 5000 trees along the main roads to reduce heat.|Trees can lower the temperature around them.|There is space along the main roads.|Trees are the only way to reduce heat.|The city has no trees at present.
The manager moved the weekly meeting from Monday morning to Tuesday morning so that more staff could attend.|More staff will be free on Tuesday morning.|It is useful for more staff to attend.|Nobody attended the Monday meetings.|Meetings should be held every day.
"Drink our juice and stay healthy." – An advertisement|People want to stay healthy.|The juice is good for health.|No other juice is healthy.|People who do not drink juice are ill.
A father told his son, "If you want to pass, stop watching television all day."|Watching television all day can harm studies.|The son may want to pass.|The son will certainly fail.|Television has no good programmes.
The airline now allows passengers to choose their seats for a small extra charge.|Some passengers care about where they sit.|Some passengers will pay to choose a seat.|All passengers want window seats.|The airline is making a loss.
"To reach the fort, take the left path; the right path is under repair." – A signboard|Visitors want to reach the fort.|Visitors can read the sign.|The left path is longer.|The right path will never open again.
The company will train its staff on the new software before it is installed.|The staff need help to use the new software.|Training will make the staff better at using it.|The old software did not work.|The staff cannot use computers.
The doctor advised the patient to walk for half an hour every day.|Walking will improve the patient's health.|The patient is able to walk.|The patient has never walked before.|Medicines are of no use to the patient.
The government has raised the tax on cigarettes to discourage smoking.|Higher prices may make people smoke less.|It is desirable that fewer people smoke.|Everyone who smokes will stop at once.|The government needs no other taxes.
"Only two rooms left at this price!" – A hotel website|A limited offer may lead people to book quickly.|Price matters to people who book rooms.|The hotel has only two rooms in all.|The price will fall tomorrow.
The coach dropped the star batter from the team because the batter missed practice.|Practice is important for players.|A rule should apply to star players too.|The batter has stopped playing cricket.|The team will win without the batter.
The shop has placed sweets and chocolates near the payment counter.|Customers may buy small items while they wait to pay.|Customers notice things near the counter.|All customers have children.|Sweets are the shop's main product.
"Apply online; no paper forms will be accepted." – A college notice|Applicants have some way to go online.|Applicants will read the notice.|Online forms never have mistakes.|The college has no office.
Asha set three alarms because she had an early flight.|One alarm may not wake her.|Missing the flight would be a problem.|Asha has never travelled by air.|The flight will be late.
The newspaper has started a page of news for children.|Some children may read the newspaper.|Children need news written in a different way.|Adults do not read newspapers.|Children do not watch television.
The office has put a box near the door for suggestions from staff.|Staff may have useful ideas.|Some staff will be willing to give suggestions.|The managers have no ideas.|Every suggestion will be accepted.
"Wear a helmet; your family is waiting for you." – A traffic police poster|A helmet can protect a rider's life.|People care about their families.|All accidents happen to riders without helmets.|Riders without families need no helmets.
The restaurant prints the number of calories next to each dish on its menu.|Some customers care about calories.|The information may affect what customers order.|All its dishes are low in calories.|Customers come only to lose weight.
Farmers were told to delay sowing because the rains are expected to be late.|Sowing depends on rain.|Farmers can change their sowing date.|There will be no rain this year.|Farmers do not watch the weather.
The library removed its fines for late returns and asked people to bring back old books.|Fines may stop people from returning old books.|Some people still have books that are overdue.|No one will ever return books late again.|The library has too many books.
The employer asked all candidates to bring their original certificates to the interview.|Copies of certificates may not be reliable.|Candidates have certificates.|All candidates are dishonest.|Certificates are the only thing that matters.`);

/** question | strong argument ×2 | weak argument ×2 */
export const ARGUMENTS = rows(`Should schools teach children how to manage money?|Yes. Every adult has to make decisions about money, and mistakes are costly.|No. The timetable is already full, and adding a subject means cutting time from reading or mathematics.|Yes. Some other countries are doing it.|No. Children do not like it.
Should cars be banned from the city centre?|Yes. It would reduce air pollution where most people walk.|No. Disabled people and delivery workers depend on vehicles to reach the centre.|Yes. Cars are ugly.|No. People have always driven there.
Should voting be made compulsory?|Yes. The result would reflect the wishes of the whole population.|No. The freedom to choose includes the freedom not to vote.|Yes. My neighbours think so.|No. It has never been done here.
Should companies let staff work from home?|Yes. It saves travel time and lets firms hire people from other cities.|No. New staff learn more slowly when they cannot sit beside experienced colleagues.|Yes. Home is a nice place.|No. Offices look better with people in them.
Should zoos be closed?|Yes. Many animals develop illnesses because they are kept in small spaces.|No. Some species survive only because zoos breed them.|Yes. Zoos are boring.|No. Children enjoy holidays.
Should homework be abolished in primary schools?|Yes. Young children need time to play and sleep, which affects their growth.|No. Short practice at home helps children remember what they learn.|Yes. Everyone hates homework.|No. Our parents had homework too.
Should plastic bags be banned?|Yes. They block drains and stay in the soil for hundreds of years.|No. Unless a cheap substitute is ready, small traders will suffer losses.|Yes. They come in dull colours.|No. People are used to them.
Should mobile phones be allowed in classrooms?|Yes. Used under a teacher's guidance, they give quick access to information.|No. Messages and games take students' attention away from lessons.|Yes. Phones are modern.|No. Phones are small and can be lost at home too.
Should the retirement age be raised?|Yes. People now live longer and can contribute their experience for more years.|No. Fewer posts would open up for young people who are looking for work.|Yes. Old people are wise.|No. Sixty is a round number.
Should public transport be free?|Yes. Fewer private cars would mean less traffic and cleaner air.|No. Without fares, the city would have to cut other services to pay for it.|Yes. Free things are nice.|No. Buses are painted red.
Should advertising aimed at young children be banned?|Yes. Young children cannot tell an advertisement from a fact.|No. Free children's programmes are paid for by advertisements.|Yes. Advertisements are loud.|No. Advertisements have been around for a long time.
Should exams be replaced by project work?|Yes. Projects test how students use knowledge over time, not just what they can memorise.|No. It is hard to be sure that a project is the student's own work.|Yes. Exams use a lot of ink.|No. Exams are a tradition.
Should fast food be taxed more heavily?|Yes. A higher price would discourage food that causes serious health problems.|No. Poorer families, who spend more of their income on food, would be hit hardest.|Yes. Fast food is served too quickly.|No. Many people like burgers.
Should night flights over cities be stopped?|Yes. Regular loss of sleep harms the health of thousands of residents.|No. Urgent medical supplies and mail are often carried at night.|Yes. Planes cannot be seen at night.|No. The stars are visible at night.
Should every student learn to code?|Yes. Coding teaches step-by-step thinking that is useful in many jobs.|No. Many schools lack trained teachers, and poor teaching would waste students' time.|Yes. Computers are everywhere in films.|No. Some famous people cannot code.
Should the use of private cars be limited to alternate days?|Yes. It would cut traffic and pollution during peak hours.|No. Where public transport is poor, people would be unable to reach work.|Yes. It has a pleasant name.|No. Cars cost a lot of money.
Should tourists be charged an entry fee at old monuments?|Yes. The money can pay for repairs that the monuments badly need.|No. A fee may keep poorer citizens from seeing their own heritage.|Yes. Tourists wear good clothes.|No. The monuments are very old.
Should shops be open all night?|Yes. People who work late shifts could buy what they need.|No. Small shops could not afford extra staff and would lose business to large chains.|Yes. Nights are long.|No. The owl is awake at night.
Should children under twelve be kept off social media?|Yes. They are easily harmed by strangers and by bullying online.|No. A ban is easy to avoid, so teaching safe use would protect them better.|Yes. Twelve is a good age.|No. Social media is colourful.
Should hospitals be run only by the government?|Yes. Care would depend on need and not on the ability to pay.|No. Without private hospitals, the number of beds would fall far short of demand.|Yes. The government is big.|No. Some hospitals have gardens.
Should uniforms be compulsory in schools?|Yes. They hide differences in family income that can lead to teasing.|No. Buying a special set of clothes is a burden for some families.|Yes. Uniforms have buttons.|No. My cousin does not wear one.
Should sportspeople be paid less?|Yes. The money saved could develop training for young players.|No. Their careers are short, and they must earn enough for later life.|Yes. They only play games.|No. They are famous.
Should paper books be replaced by e-books in schools?|Yes. One device can carry all the books, and new editions cost little to send.|No. Many students have no reliable electricity or internet at home.|Yes. Paper is white.|No. Books smell nice.
Should dams be built on large rivers?|Yes. They supply water and electricity to large areas.|No. They can flood villages and force thousands of people to move.|Yes. Dams look impressive.|No. Rivers are beautiful in songs.
Should the working week be cut to four days?|Yes. Trials show that rested staff make fewer mistakes and stay longer in their jobs.|No. Services such as hospitals would need many more staff to cover the lost hours.|Yes. Four is less than five.|No. The week has always had seven days.
Should drones be allowed to deliver parcels?|Yes. They can reach remote places quickly when roads are blocked.|No. A falling drone could injure people in crowded areas.|Yes. Drones are fun to watch.|No. Birds also fly.`);

/** problem | action that follows ×2 | action that does not follow ×2 */
export const ACTIONS = rows(`Several people fell ill after drinking water from the town's main tank.|The tank should be cleaned and its water tested.|People should be told to boil water until the tests are clear.|The town should be moved to another place.|People should stop drinking water.
Many students failed the mathematics exam this year.|Extra classes should be arranged for weak students.|The school should find out why so many students failed.|Mathematics should be removed from the course.|All mathematics teachers should be dismissed at once.
A narrow bridge on the highway has developed cracks.|Heavy vehicles should be kept off the bridge until it is checked.|Engineers should inspect the bridge without delay.|All bridges in the country should be closed.|The highway should be abandoned.
The number of road accidents near the school has gone up.|Speed breakers and warning signs should be placed near the school.|Traffic police should be present when school opens and closes.|The school should be closed for ever.|Children should stop going to school.
The city's garbage has not been collected for a week.|The city should arrange for the garbage to be collected at once.|The cause of the delay should be found and removed.|Residents should burn the garbage in the street.|People should stop producing garbage.
A large number of customers complained about late deliveries.|The company should examine its delivery process.|Customers should be told in advance about any delay.|The company should stop taking orders.|The company should ignore the complaints.
Heavy rain is expected in the coastal villages tomorrow.|People in low areas should be warned.|Rescue teams should be kept ready.|All houses near the coast should be pulled down today.|Weather forecasts should be stopped to avoid panic.
Three computers in the office were infected by a virus through an e-mail.|The infected computers should be taken off the network.|Staff should be told not to open unknown attachments.|The office should stop using computers.|All the staff should be dismissed.
Many trees in the park are dying from a fungus.|Experts should be asked how to treat the trees.|The infected trees should be kept apart from healthy ones where possible.|All the trees in the city should be cut down.|The park should be turned into a car park.
Bank customers have lost money to callers who pretend to be bank staff.|The bank should warn customers not to share their passwords.|The police should trace the callers.|The bank should close all accounts.|People should stop using phones.
The village school has only one teacher for ninety children.|More teachers should be appointed.|Until then, trained volunteers may be asked to help.|Sixty children should be sent home for good.|The teacher should be punished.
A fire broke out in a cinema that had no emergency exit.|All cinemas should be checked for safety exits.|The cinema should not reopen until it has an exit.|All cinemas should be closed permanently.|People should stop watching films.
The factory is releasing coloured waste into the river.|The factory should be told to treat its waste first.|The water should be tested downstream.|The river should be filled with soil.|All factories should be shut.
Prices of onions have doubled because of a poor harvest.|The government may bring in onions from other regions.|Hoarding by traders should be checked.|People should be banned from eating onions.|Farmers should be fined for the poor harvest.
Passengers often miss their trains because platform changes are announced late.|Changes should be announced earlier.|Screens should show the platform numbers clearly.|Trains should stop using platforms.|Passengers who miss trains should be fined.
A new disease has been reported in a neighbouring country.|Travellers from that country should be screened.|Hospitals should be given information about the disease.|All travel in the world should stop for a year.|The report should be hidden from the public.
Employees are leaving the company within a year of joining.|The company should ask them why they are leaving.|Pay and working conditions should be reviewed.|Employees should be locked in by force.|The company should stop hiring for ever.
The reservoir is at its lowest level in ten years.|The use of water for washing cars and lawns should be limited.|People should be asked to save water.|Drinking water should be cut off completely.|The reservoir should be sold.
Many cyclists are injured at night because drivers cannot see them.|Cyclists should be encouraged to use lights.|Street lighting should be improved.|Bicycles should be banned.|Drivers should not drive at night.
The library is losing many books through theft.|A checking system should be placed at the exit.|Costly books should be kept where staff can see them.|The library should lock all its books away.|Reading should be discouraged.
A popular website was not available on the first day of applications.|The last date should be extended.|The website should be made able to handle more users.|All applications should be cancelled.|People should be told not to apply.
Stray dogs have bitten several children in the area.|The bitten children should get medical treatment.|The dogs should be vaccinated and moved to shelters.|Children should never leave their homes.|All animals in the city should be killed.
The new ticket machines confuse older passengers.|Staff should be there to help passengers use them.|The instructions should be made simpler.|Older passengers should not travel.|The machines should be broken.
A large crowd is expected at the temple during the festival.|Separate gates for entry and exit should be arranged.|Medical help should be kept ready.|The festival should be cancelled every year.|The temple should be shifted.
Farmers are burning crop waste, and the smoke is reaching the city.|Farmers should be given a cheap way to use the waste.|Farmers should be told about the harm caused by the smoke.|Farming should be stopped near the city.|City people should leave their homes.
Two banks in the town have been robbed this month.|Police patrols should be increased near banks.|Banks should check their alarms and cameras.|All banks should be closed for good.|People should keep no money.`);

/** cause | effect */
export const CAUSES = rows(`The city received record rainfall last night.|Several low-lying streets were flooded this morning.
The power supply failed for six hours.|Food in many refrigerators was spoiled.
The factory installed new machines.|The factory's output rose by a third.
A tree fell across the railway line.|Trains on the route were delayed.
The school hired two experienced coaches.|The school team reached the final for the first time.
The price of petrol went up sharply.|Many people switched from cars to buses.
A key witness changed the story in court.|The judge ordered a fresh inquiry.
The star singer lost her voice.|The concert was put off by a month.
The river dam released a large amount of water.|Villages below the dam were told to move to safety.
The company launched a cheaper phone.|Its share of the phone market grew.
The bakery used old flour.|Customers returned the bread.
The museum made entry free on Sundays.|The number of Sunday visitors tripled.
A popular film was shot in the hill town.|Hotels in the hill town are full of tourists.
The bridge was closed for repairs.|Commuters had to take a longer route.
The new manager listened to staff complaints.|Fewer employees resigned this year.
A virus damaged the hospital's computers.|Doctors had to keep records on paper.
The winter was unusually warm.|Sales of woollen clothes dropped.
The wheat crop failed in the north.|The price of bread increased.
The road was widened last year.|Traffic jams on the road have become rare.
The airline's staff went on strike.|Dozens of flights were cancelled.
The author won a major prize.|All copies of the author's book were sold out.
Street lights were installed on the lane.|Residents now feel safe walking there at night.
The well was not covered.|A goat fell into it.
The teacher explained the topic with models.|Most of the class answered the topic test correctly.
The team trained at high altitude for a month.|The team's stamina improved.
The government cut the tax on electric cars.|Sales of electric cars rose.
Bees disappeared from the orchard.|The orchard produced very little fruit.
A thick fog covered the airport.|Planes were sent to other cities.
The shop gave poor service for months.|The shop lost most of its regular customers.
The company did not test the toy properly.|The toy had to be recalled.
The gardener forgot to water the seedlings.|The seedlings dried up.
The clinic began opening on weekends.|Waiting times at the clinic became shorter.
The ferry's engine broke down.|Islanders could not reach the mainland.
A new office park opened in the suburb.|House rents in the suburb increased.
The council fined people who dropped litter.|The market square became much cleaner.
The runner injured a knee.|The runner withdrew from the race.`);

/** effect A | effect B | their common cause */
export const COMMON = rows(`Schools in the district were closed on Tuesday.|Flights to the district were cancelled on Tuesday.|a severe storm in the district
Umbrella sales rose sharply this week.|The cricket match was abandoned this week.|heavy rain this week
Ice cream sellers ran short of stock.|The number of people at swimming pools doubled.|very hot weather
Shops in the town centre put up their shutters early.|Extra police were placed in the town centre.|expected unrest in the town centre
Traffic lights stopped working across the city.|Lifts in many city buildings got stuck.|a power failure in the city
Hotels raised their prices for August.|Airlines added extra flights for August.|the holiday season in August
Demand for face masks went up.|Hospitals added more beds.|the spread of an illness
Vegetable prices rose in the city.|Many trucks were stuck on the highway outside the city.|a blocked highway
Wild animals were seen near villages.|Streams in the forest have dried up.|a long drought
Many people stayed up late on Sunday.|Pizza shops had record orders on Sunday night.|a big match on television on Sunday night
Cracks appeared in walls across the town.|People ran out of their houses at midnight.|an earthquake
The company froze hiring.|The company cancelled its yearly party.|a fall in the company's income
Students crowded the library in April.|Coffee shops near the college stayed open late in April.|exams held at the college in April
Flags were flown at half-mast.|Government offices were closed for a day.|a day of national mourning
Many trees were uprooted.|Mobile phone towers fell down.|a cyclone
Sales of sweets went up in the city.|Tailors in the city had more work than usual.|an approaching festival`);

/** premise | conclusion | strengthens | weakens | assumption | irrelevant ×2 */
export const CRITICAL = rows(`Since the café began playing slow music, customers have been spending more.|Slow music makes customers spend more.|When the music was turned off for a week, spending fell again.|The café doubled its prices in the same month.|Nothing else that affects spending changed at the same time.|The café owner used to be a musician.|The café has large windows.
Students who eat breakfast score higher in tests.|Eating breakfast improves test scores.|When a group of students began eating breakfast, their scores rose.|Students who eat breakfast also sleep longer and study more.|The higher scores are not caused by some other habit.|Breakfast is served before lunch.|Some tests are held in the afternoon.
The town with the most police officers also has the most crime.|Police officers cause crime.|Crime fell in towns that reduced their police force.|Towns with high crime hire more officers to deal with it.|High crime is not the reason for the large number of officers.|Police uniforms differ from town to town.|The town was founded long ago.
Our city's new cycle lanes are empty at noon.|The cycle lanes are a waste of money.|Counts taken at every hour of the day show hardly any cyclists.|The lanes are full in the morning and evening.|Noon is a fair time to judge how much the lanes are used.|The lanes are painted green.|Cycling is a sport in the Olympics.
Sales rose by 20% after we changed the packet.|The new packet attracted buyers.|In shops that kept the old packet, sales did not change.|A rival product was taken off the market in the same week.|The rise was not due to some other event.|The new packet took a year to design.|The product is sold in many cities.
The tutor's students all passed the entrance exam.|The tutor is an excellent teacher.|Many of the students had failed the exam before joining the tutor.|The tutor accepts only students who already have top marks.|The students would not have passed without the tutor.|The tutor lives near the exam centre.|The exam has two sections.
People who own dogs walk more than people who do not.|Buying a dog will make you walk more.|People who were given dogs began to walk twice as far as before.|People who already love walking are the ones who buy dogs.|Dog owners did not walk just as much before they had a dog.|Some dogs are larger than others.|Cats sleep for most of the day.
A survey on our website shows that 90% of people shop online.|Almost everyone in the country shops online.|A door-to-door survey found the same figure.|Only people who already use the internet could answer the survey.|Visitors to the website are typical of the whole country.|The website was redesigned last year.|Online shops accept many kinds of cards.
The new medicine cleared the cold in seven days.|The medicine cures colds.|Patients who did not take it were ill for three weeks.|Colds usually clear up in seven days without any medicine.|The patients would not have recovered as quickly without the medicine.|The medicine tastes of orange.|The medicine is sold in small bottles.
Employees who sit near a window complain less.|Daylight improves the mood of employees.|Moods improved when employees were moved to desks near windows.|Window seats are given only to senior staff, who are paid more.|Those who sit near windows do not differ in some other important way.|The windows are cleaned every month.|The office is on the third floor.
The number of accidents on the highway fell after cameras were installed.|The cameras made drivers more careful.|Average speeds near the cameras dropped as soon as they were installed.|Half the traffic moved to a new road that opened at the same time.|The amount of traffic on the highway did not fall.|The cameras were made abroad.|The highway has four lanes.
The film earned more in its first week than any other film this year.|It is the best film of the year.|Critics and viewers gave it the highest ratings of the year.|It was shown in three times as many cinemas as any other film.|Earnings in the first week show how good a film is.|The film was shot in five cities.|The film is two hours long.
Villages with a health centre report more cases of illness than villages without one.|Health centres do not keep people healthy.|Death rates are also higher in villages with a health centre.|Illnesses go unrecorded in villages without a health centre.|Cases are recorded equally well in all the villages.|Health centres are painted white.|Some villages are close to a river.
Our team lost both matches in which the new captain led them.|The new captain is a poor leader.|The players say that the captain's decisions confused them.|The two best players were injured during both matches.|The team was not weakened by anything else.|The captain is left-handed.|The matches were shown on television.
A company that allowed naps at work saw fewer errors.|Naps reduce errors at work.|Errors rose again when naps were stopped.|The company brought in a new checking system in the same month.|Nothing else that reduces errors was introduced.|The company makes furniture.|The nap room has blue walls.
Few people came to the free concert in the park.|People in the town do not like music.|Paid concerts in the town are also nearly empty.|The concert was not announced until an hour before it began.|People knew about the concert.|The park has a fountain.|The concert had three singers.
Children who own many books read better.|Giving books to children will make them read better.|A project that gave free books to children raised their reading scores.|Children who own many books have parents who read to them daily.|Owning the books, and not something else in the home, improves reading.|Some books have hard covers.|Children's books often have pictures.
The old bridge has stood for 200 years.|The old bridge is safe to use.|Engineers tested it last month and found no damage.|It was built for carts and now carries heavy trucks.|A bridge that has lasted so long will not fail now.|The bridge appears on a postage stamp.|The bridge crosses a narrow river.
The rival firm spends twice as much on advertising as we do and sells twice as much.|If we double our advertising, our sales will double.|Last time we doubled our advertising, sales doubled.|The rival's products are cheaper and better than ours.|Advertising is the main reason for the rival's higher sales.|The rival's office is in the same city.|Advertisements can be printed in colour.
Crop yields fell in the fields where the new seed was used.|The new seed is worse than the old seed.|In a trial on the same field, the old seed gave a higher yield.|The new seed was sown only in the driest fields.|The fields were alike in other ways.|The seed is sold in ten-kilogram bags.|The farmers sowed in June.
Most of the people who climbed the mountain last year were under thirty.|Older people are not fit enough to climb it.|Many people over thirty tried and had to turn back.|The climb was advertised only at colleges.|Older people tried or wished to climb the mountain.|The mountain is covered with snow in winter.|The climb takes two days.
Shops that opened a branch on the main street did better than those in the lanes.|Moving to the main street will raise our sales.|A shop like ours tripled its sales after moving to the main street.|Only the richest shops could afford the main street.|The location, and not the kind of shop, caused the difference.|The main street is lined with trees.|The lanes have old names.
The number of students who study history has halved.|Young people are no longer interested in the past.|Museums and history programmes also report fewer young visitors.|Colleges have cut the number of history seats by half.|The number of students shows how interested young people are.|History books are often thick.|The history department has moved to a new building.
The restaurant replaced its chef, and its rating went up.|The new chef cooks better than the old one.|Reviews now praise the taste of the food.|The restaurant also began to give discounts for good reviews.|The rating went up because of the food.|The new chef is from another city.|The restaurant seats fifty people.
Countries where people eat more fish have less heart disease.|Eating more fish protects the heart.|People who were asked to eat more fish had fewer heart problems later.|People in those countries also exercise far more.|No other difference between the countries explains the result.|Fish can be cooked in many ways.|Some fish live in rivers.
After the speed limit was lowered, the journey time in the city did not change.|Lower speed limits do not slow down traffic.|Cities elsewhere found the same result.|Half the drivers left the city for the holidays that week.|The traffic was otherwise normal when the times were measured.|The signs were put up at night.|The city has three bus stations.`);

/** if P | then Q | P true | P false | Q true | Q false */
export const IFTHEN = rows(`it rains|the match is cancelled|It rained.|It did not rain.|The match was cancelled.|The match was not cancelled.
a student is late|the student signs the register|Asha was late.|Asha was not late.|Asha signed the register.|Asha did not sign the register.
the light is red|the driver stops|The light was red.|The light was not red.|The driver stopped.|The driver did not stop.
the shop is open|the sign is lit|The shop is open.|The shop is not open.|The sign is lit.|The sign is not lit.
a number is divisible by 10|it is divisible by 5|The number is divisible by 10.|The number is not divisible by 10.|The number is divisible by 5.|The number is not divisible by 5.
the battery is dead|the torch does not work|The battery is dead.|The battery is not dead.|The torch does not work.|The torch works.
the alarm rings|the dog barks|The alarm rang.|The alarm did not ring.|The dog barked.|The dog did not bark.
a person has a pass|the guard lets the person in|Ravi has a pass.|Ravi does not have a pass.|The guard let Ravi in.|The guard did not let Ravi in.
the tank is full|the pump switches off|The tank is full.|The tank is not full.|The pump is off.|The pump is on.
the train is on time|Neha reaches office by nine|The train was on time.|The train was not on time.|Neha reached office by nine.|Neha did not reach office by nine.
a shape is a square|it has four equal sides|The shape is a square.|The shape is not a square.|The shape has four equal sides.|The shape does not have four equal sides.
the manager is away|the meeting is postponed|The manager was away.|The manager was not away.|The meeting was postponed.|The meeting was not postponed.
the temperature drops below 5 °C|the heater starts|The temperature dropped below 5 °C.|The temperature did not drop below 5 °C.|The heater started.|The heater did not start.
a customer buys two shirts|the customer gets a free tie|Omar bought two shirts.|Omar did not buy two shirts.|Omar got a free tie.|Omar did not get a free tie.
the team wins today|it plays in the final|The team won today.|The team did not win today.|The team plays in the final.|The team does not play in the final.
the milk is sour|the cook throws it away|The milk was sour.|The milk was not sour.|The cook threw the milk away.|The cook did not throw the milk away.
the password is wrong|the door stays locked|The password was wrong.|The password was right.|The door stayed locked.|The door did not stay locked.
a plant gets no water|it dies|The plant got no water.|The plant got water.|The plant died.|The plant did not die.
Kiran goes to the party|Leena goes too|Kiran went to the party.|Kiran did not go to the party.|Leena went to the party.|Leena did not go to the party.
the file is larger than 5 MB|the system rejects it|The file is larger than 5 MB.|The file is not larger than 5 MB.|The system rejected the file.|The system did not reject the file.
the river rises above the mark|the siren sounds|The river rose above the mark.|The river did not rise above the mark.|The siren sounded.|The siren did not sound.
the judge is ill|the hearing is moved|The judge was ill.|The judge was not ill.|The hearing was moved.|The hearing was not moved.
a book is overdue|the borrower pays a fine|The book was overdue.|The book was not overdue.|The borrower paid a fine.|The borrower did not pay a fine.
the wind is strong|the boats stay in the harbour|The wind is strong.|The wind is not strong.|The boats stayed in the harbour.|The boats did not stay in the harbour.
the baby sleeps|the house is quiet|The baby is asleep.|The baby is not asleep.|The house is quiet.|The house is not quiet.
a worker completes the course|the worker gets a certificate|Dev completed the course.|Dev did not complete the course.|Dev got a certificate.|Dev did not get a certificate.
the road is closed|the bus takes the hill route|The road was closed.|The road was not closed.|The bus took the hill route.|The bus did not take the hill route.`);

/** Five steps in natural order */
export const ORDERS = rows(`Seed|Plant|Flower|Fruit|Harvest
Birth|Childhood|Youth|Middle age|Old age
Letter|Word|Sentence|Paragraph|Chapter
Second|Minute|Hour|Day|Week
Village|District|State|Country|Continent
Egg|Caterpillar|Cocoon|Butterfly|Laying eggs
Wake up|Brush|Breakfast|Office|Dinner
Application|Written test|Interview|Selection|Joining
Cotton|Yarn|Cloth|Shirt|Shop
Foundation|Walls|Roof|Paint|Moving in
Illness|Doctor|Prescription|Medicine|Recovery
Crime|Complaint|Investigation|Arrest|Trial
Tree|Log|Pulp|Paper|Notebook
Ploughing|Sowing|Watering|Reaping|Selling
Millimetre|Centimetre|Metre|Kilometre|Light year
Gram|Kilogram|Quintal|Tonne|Megatonne
Infant|Toddler|Child|Teenager|Adult
Nursery|Primary school|High school|College|Research
Ticket booking|Security check|Boarding|Take-off|Landing
Milk|Curd|Butter|Ghee|Sweets
Clouds|Rain|River|Sea|Salt
Nomination|Campaign|Voting|Counting|Result
Atom|Molecule|Cell|Tissue|Organ
Idea|Design|Prototype|Testing|Launch
Ant|Rat|Cat|Horse|Elephant
Bicycle|Motorcycle|Car|Bus|Train
Walk|Jog|Run|Sprint|Rest
Wheat|Flour|Dough|Bread|Sandwich
Writer|Editor|Printer|Bookshop|Reader
Kindling|Spark|Flame|Smoke|Ash
Order|Payment|Packing|Dispatch|Delivery
Room|House|Street|Town|State
Hundred|Thousand|Lakh|Million|Crore
Captain|Major|Colonel|Brigadier|General
Dawn|Noon|Afternoon|Dusk|Midnight`);
export const ORDER_NOTE = { 14: "smallest to largest", 15: "lightest to heaviest", 24: "smallest to largest", 25: "smallest to largest", 32: "smallest to largest", 33: "lowest to highest rank", 22: "smallest to largest", 4: "smallest to largest", 2: "smallest to largest", 3: "shortest to longest", 31: "smallest to largest" };

/** relation : pairs */
export const RELATIONS = [
  ["worker and tool", "carpenter-saw,tailor-needle,farmer-plough,painter-brush,barber-scissors,surgeon-scalpel,blacksmith-hammer,gardener-spade,sculptor-chisel,writer-pen,chef-ladle,photographer-camera"],
  ["worker and workplace", "teacher-school,judge-court,chef-kitchen,actor-stage,pilot-cockpit,nurse-hospital,sailor-ship,scientist-laboratory,librarian-library,artist-studio,miner-mine,astronomer-observatory"],
  ["animal and its young", "cow-calf,dog-puppy,cat-kitten,horse-foal,sheep-lamb,lion-cub,hen-chick,duck-duckling,goat-kid,deer-fawn,pig-piglet,swan-cygnet"],
  ["animal and its home", "bee-hive,bird-nest,spider-web,horse-stable,lion-den,dog-kennel,rabbit-burrow,pig-sty,eagle-eyrie,cow-shed,hen-coop,ant-anthill"],
  ["animal and its sound", "dog-bark,cat-mew,lion-roar,horse-neigh,duck-quack,snake-hiss,owl-hoot,frog-croak,wolf-howl,elephant-trumpet,donkey-bray,pigeon-coo"],
  ["group and its members", "flock-sheep,herd-cattle,pack-wolves,school-fish,swarm-bees,crew-sailors,choir-singers,team-players,fleet-ships,bunch-grapes,army-soldiers,jury-jurors"],
  ["country and its capital", "France-Paris,Japan-Tokyo,Italy-Rome,Egypt-Cairo,Nepal-Kathmandu,Kenya-Nairobi,Spain-Madrid,Russia-Moscow,Peru-Lima,Greece-Athens,Iran-Tehran,Cuba-Havana"],
  ["country and its currency", "Japan-Yen,India-Rupee,Russia-Rouble,China-Yuan,Bangladesh-Taka,Thailand-Baht,Israel-Shekel,Poland-Zloty,Brazil-Real,Malaysia-Ringgit,South Africa-Rand,Vietnam-Dong"],
  ["instrument and what it measures", "thermometer-temperature,barometer-air pressure,speedometer-speed,scale-weight,clock-time,ruler-length,ammeter-current,hygrometer-humidity,seismograph-earthquakes,odometer-distance,anemometer-wind speed,protractor-angle"],
  ["study and its subject", "botany-plants,zoology-animals,geology-rocks,astronomy-stars,entomology-insects,cardiology-heart,ornithology-birds,meteorology-weather,philology-languages,seismology-tremors,dermatology-skin,ophthalmology-eyes"],
  ["product and its raw material", "paper-pulp,bread-flour,butter-milk,jewellery-gold,furniture-wood,wine-grapes,shoes-leather,glass-sand,cheese-curd,jam-fruit,bricks-clay,tyres-rubber"],
  ["creator and creation", "author-novel,poet-verse,composer-symphony,sculptor-statue,architect-building,baker-cake,potter-pot,director-film,cobbler-shoe,playwright-play,programmer-software,tailor-suit"],
  ["word and its opposite", "hot-cold,brave-cowardly,ancient-modern,victory-defeat,generous-mean,expand-contract,rough-smooth,arrive-depart,scarce-plentiful,shallow-deep,rigid-flexible,praise-blame"],
  ["weaker and stronger degree", "warm-boiling,big-gigantic,cold-freezing,happy-ecstatic,hungry-starving,tired-exhausted,angry-furious,breeze-gale,drizzle-downpour,small-tiny,scared-terrified,dirty-filthy"],
  ["part and whole", "petal-flower,page-book,wheel-car,key-keyboard,finger-hand,sail-yacht,blade-fan,leaf-branch,toe-foot,rung-ladder,sleeve-jacket,lens-telescope"],
].map(([n, p]) => [n, p.split(",").map((x) => { const i = x.lastIndexOf("-"); return [x.slice(0, i), x.slice(i + 1)]; })]);

/** class : members. Classes in the same group overlap, so they are never mixed. */
export const CLASSES = [
  ["fruits", "mango,banana,guava,papaya,grape,pear,cherry", 1], ["root vegetables", "carrot,radish,beetroot,turnip,sweet potato", 1], ["spices", "turmeric,cumin,pepper,clove,cardamom,cinnamon", 1],
  ["birds", "sparrow,eagle,parrot,crow,pigeon,swallow", 2], ["mammals that live in the sea", "whale,dolphin,seal,walrus,porpoise", 3], ["reptiles", "lizard,crocodile,tortoise,snake,gecko", 4], ["insects", "ant,beetle,butterfly,mosquito,cockroach,wasp", 5],
  ["metals", "iron,copper,silver,zinc,nickel,tin", 6], ["gases", "oxygen,nitrogen,helium,hydrogen,argon,neon", 7], ["planets", "Venus,Mars,Jupiter,Saturn,Neptune,Uranus", 8],
  ["string instruments", "violin,guitar,sitar,cello,harp", 9], ["wind instruments", "flute,clarinet,trumpet,saxophone,oboe", 9], ["percussion instruments", "drum,tabla,cymbals,tambourine,gong", 9],
  ["kinds of cloth", "silk,cotton,linen,velvet,denim,wool", 10], ["footwear", "sandals,boots,slippers,sneakers,loafers", 10], ["headgear", "cap,turban,helmet,beret,crown", 10],
  ["capital cities", "Paris,Tokyo,Rome,Cairo,Madrid,Moscow,Lima", 11], ["rivers", "Ganga,Nile,Amazon,Thames,Danube,Volga", 12], ["continents", "Asia,Africa,Europe,Australia,Antarctica", 13],
  ["polygons", "triangle,pentagon,hexagon,rectangle,rhombus,octagon", 14], ["solid shapes", "cube,sphere,cone,cylinder,pyramid,prism", 15],
  ["relatives", "uncle,cousin,nephew,aunt,brother,niece", 16], ["occupations", "plumber,lawyer,tailor,baker,pilot,surgeon", 17], ["feelings", "anger,joy,fear,grief,envy,pride", 18],
  ["colours", "red,green,yellow,purple,brown,blue", 19], ["kitchen tools", "ladle,whisk,grater,sieve,spatula,peeler", 20], ["carpenter's tools", "saw,chisel,hammer,plane,drill", 20],
  ["units of length", "metre,inch,mile,foot,yard", 21], ["ball games", "cricket,football,tennis,hockey,basketball,golf", 22], ["water transport", "ship,ferry,canoe,yacht,raft,kayak", 23],
].map(([n, m, g]) => [n, m.split(","), g]);

export const DICT = "able about above accept across action active actual advance advice again agent agree airport alarm album almost alone amount anchor angle animal answer apple arrow article autumn balance bamboo banana banner barrel basket battle beacon beauty before behind belong beside better beyond bitter blanket border bottle branch breeze bridge bright bronze bucket budget bundle burden butter cabin cactus camera camp canal candle canoe canvas carbon career cargo carpet carry castle casual cattle caution cement center chance change charge cheese cherry choice circle circus climate closet clover coast coffee colour column comet common copper corner cotton county couple course cousin cover cradle crater cream credit cricket crisis crystal culture current custom dagger damage dancer danger daring debate decide defend degree demand depend desert design detail device dinner direct doctor dollar donkey double dragon drawer driver during".split(" ");
export const BASE = "ADMINISTRATION INDEPENDENCE CONSTRUCTION ENVIRONMENT IMAGINATION EXAMINATION CELEBRATION INTERNATIONAL PHOTOGRAPHER TEMPERATURE MANUFACTURE CONVERSATION OBSERVATION TRANSPORTATION DETERMINATION RESPONSIBILITY COMMUNICATION".split(" ");
export const SUBWORDS = "STATION MINISTER RATION TRAIN NATION MOTION START MIND DENIM TRADE PENCIL NEED PEN DEEP TRUCK CONTRACT NOTION ACTION COIN RUST MOVIE ENTER TORN VEIN MINT NEVER MAGNET IMAGE GAIN ANIMAL TOMATO GIANT EXAM MANIA NINE TEAM ANIMATE BRACE RELATION LABOUR CEREAL CABLE NEEDLE TIDE RETAIL LANTERN ALIEN TAILOR GRAPH PAPER TOP HOPE PATH REPORT PORT TEAR PURE METER RUPEE TEMPER MATURE FACTURE FACE CRATE CURE FARMER VERSE OCEAN CARE STONE RAVEN COVERT BOAT STORE SERVE VISIT ORBIT TRANSPORT SPORT PATROL PARROT SPIRIT TERMINATE DIAMOND MARINE REMIND NAME DINER SPONSOR POSSIBLE LIBERTY NOISE RISE BOIL MUSIC COMMON UNION TONIC CAMION MOUNTAIN PEARL MOTHER DOCTOR SUMMER WINTER".split(" ");
