# What a simulated screen reader says

A real screen reader, Orca, on the live site: [SCREEN-READER-ORCA.md](SCREEN-READER-ORCA.md).

Written by `scripts/evidence.mjs`. The [virtual screen reader](https://github.com/guidepup/virtual-screen-reader) started at the top of the
first page, moved on item by item, and pressed Start, Next, Finish and "Make my plan" when it reached them, with the
Crowd dial one step up. This is the run in Chromium: 234 phrases. It is a simulation, not a person.

Measured at commit `1224ccd3384442b6e9c0005847e13bef42d75616`.

## First screen

- document
- link, Skip to content
- paragraph
- This is practice. At school, a fire alarm means go.
- end of paragraph
- banner
- link, Quiet Drill home
- Quiet Drill
- end of link, Quiet Drill home
- navigation, Main
- link, My plan
- link, For teachers
- link, About
- end of navigation, Main
- group, Language
- button, EN, pressed
- button, BM, not pressed
- end of group, Language
- button, Display, 1 control, not expanded
- end of banner
- main
- region, Practice the fire drill before the fire drill.
- heading, Practice the fire drill before the fire drill., level 1
- paragraph
- For autistic students, and anyone who finds fire drills too loud, sudden or crowded. Each of those has its own dial. They all start at zero, and only you can turn them up.
- end of paragraph
- image, A school from the side. A classroom with a clock and a fire alarm. Then a hallway, a door and the meeting place outside.
- group, Three dials
- Sound
- button, Turn Sound down, disabled
- slider, Sound, No sound at all., orientated horizontally, max value 4, min value 0, current value Off
- button, Turn Sound up
- paragraph
- No sound at all.
- end of paragraph
- Surprise
- button, Turn Surprise down, disabled
- slider, Surprise, The alarm starts when you press Start., orientated horizontally, max value 4, min value 0, current value You start it
- button, Turn Surprise up
- paragraph
- The alarm starts when you press Start.
- end of paragraph
- Crowd
- button, Turn Crowd down
- slider, Crowd, 4 other students., orientated horizontally, max value 4, min value 0, current value A few classmates
- button, Turn Crowd up
- paragraph
- 4 other students.
- end of paragraph
- end of group, Three dials
- button, Start the drill, Off. You start it. A few classmates.

## Step 1

- heading, The alarm starts., level 2
- paragraph
- A fire alarm means leave the building. This one is practice.
- end of paragraph
- group, Drill controls
- button, Next

## Step 2

- heading, Leave your work. Get ready to go., level 2
- paragraph
- You do not need to finish it.
- end of paragraph
- group, Drill controls
- button, Next

## Step 3

- heading, Leave your things., level 2
- paragraph
- Your bag stays here. If your ear muffs or headphones are within reach, take them. Do not go back for them.
- end of paragraph
- group, Drill controls
- button, Next

## Step 4

- heading, Line up at the door., level 2
- paragraph
- You can ask to be first or last in line.
- end of paragraph
- group, Drill controls
- button, Next

## Step 5

- heading, Walk out with your class., level 2
- paragraph
- Walk, don't run. You can cover your ears.
- end of paragraph
- group, Drill controls
- button, Next

## Step 6

- heading, Go to the meeting place., level 2
- paragraph
- It is outside, away from the building.
- end of paragraph
- group, Drill controls
- button, Next

## Step 7

- heading, Wait while names are called., level 2
- paragraph
- Stay here, even if the alarm stops. When you hear your name, answer or put up your hand.
- end of paragraph
- group, Drill controls
- button, Next

## Step 8

- heading, Go back in only when your teacher says so., level 2
- paragraph
- Your teacher says it now. The drill is over.
- end of paragraph
- group, Drill controls
- button, Finish

## After the drill

- button, Finish
- document
- link, Skip to content
- paragraph
- This is practice. At school, a fire alarm means go.
- end of paragraph
- banner
- link, Quiet Drill home
- Quiet Drill
- end of link, Quiet Drill home
- navigation, Main
- link, My plan
- link, For teachers
- link, About
- end of navigation, Main
- group, Language
- button, EN, pressed
- button, BM, not pressed
- end of group, Language
- button, Display, 1 control, not expanded
- end of banner
- main
- region, Practice the fire drill before the fire drill.
- image, The drill. Outside.
- heading, You went through the whole drill., level 2
- paragraph
- How was it? You can skip this.
- end of paragraph
- group, How was it? You can skip this.
- button, Okay, not pressed
- button, A bit much, not pressed
- button, Too much, not pressed
- end of group, How was it? You can skip this.
- link, Make my plan

## My plan

- main
- heading, My drill plan, level 1
- paragraph
- Fill in what you want. Skip the rest. Print it and give it to a teacher you trust. This page does not save it.
- end of paragraph
- form, What goes on your plan
- My name
- Up to 30 letters
- textbox, My name Up to 30 letters
- group, What helps me
- What helps me
- checkbox, Ear muffs or headphones, not checked
- Ear muffs or headphones
- checkbox, Covering my ears, not checked
- Covering my ears
- checkbox, Walking next to someone I know, not checked
- Walking next to someone I know
- checkbox, Being first in line, not checked
- Being first in line
- checkbox, Being last in line, not checked
- Being last in line
- checkbox, Leaving a little before everyone else (planned drills only), not checked
- Leaving a little before everyone else (planned drills only)
- checkbox, Holding something, not checked
- Holding something
- checkbox, Knowing how long it will take, not checked
- Knowing how long it will take
- checkbox, A quiet place afterwards, not checked
- A quiet place afterwards
- Something else that helps
- Up to 80 letters
- textbox, Something else that helps Up to 80 letters
- end of group, What helps me
- group, Please tell me before a drill
- Please tell me before a drill
- radio, No answer, checked, position 1, set size 5
- No answer
- radio, The day before, not checked, position 2, set size 5
- The day before
- radio, That morning, not checked, position 3, set size 5
- That morning
- radio, 5 minutes before, not checked, position 4, set size 5
- 5 minutes before
- radio, I'd rather not know, not checked, position 5, set size 5
- I'd rather not know
- end of group, Please tell me before a drill
- I walk with
- Up to 40 letters
- textbox, I walk with Up to 40 letters
- We meet at
- Up to 40 letters
- textbox, We meet at Up to 40 letters
- group, If it gets too much, I keep going with my class and I
- If it gets too much, I keep going with my class and I
- checkbox, raise my hand, not checked
- raise my hand
- checkbox, show this page, not checked
- show this page
- checkbox, tap my teacher's arm, not checked
- tap my teacher's arm
- Something else
- Up to 60 letters
- textbox, Something else Up to 60 letters
- end of group, If it gets too much, I keep going with my class and I
- group, Before the next drill
- Before the next drill
- paragraph
- These print as boxes to tick with a pen.
- end of paragraph
- list
- listitem, level 1, position 1, set size 4
- Walk the real way out once, on a quiet day, with an adult I trust
- end of listitem, level 1, position 1, set size 4
- listitem, level 1, position 2, set size 4
- See where the fire alarm is, with an adult. Look, don't touch.
- end of listitem, level 1, position 2, set size 4
- listitem, level 1, position 3, set size 4
- Ask if the alarm flashes
- end of listitem, level 1, position 3, set size 4
- listitem, level 1, position 4, set size 4
- Ask where to go if I am not in class when it sounds
- end of listitem, level 1, position 4, set size 4
- end of list
- end of group, Before the next drill
- group, What I practiced
- What I practiced
- paragraph
- The three dials when your last drill started.
- end of paragraph
- checkbox, Add what I practiced, not checked
- Add what I practiced
- end of group, What I practiced
- group, The eight steps
- The eight steps
- paragraph
- They print on a second page.
- end of paragraph
- checkbox, Add the eight steps as pictures, not checked
- Add the eight steps as pictures
- end of group, The eight steps
- button, Print my plan
