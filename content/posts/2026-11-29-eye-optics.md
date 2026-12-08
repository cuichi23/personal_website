---
title: "Augenoptik: what the glasses actually do"
slug: eye-optics
date: 2026-11-29
summary: >-
  A ray-optics applet for the chair in an optician's shop. The customer has
  just been told a number. This shows where the light lands now, where it
  should land, why the contact lens number differs from the spectacle number,
  and what the difference looks like from inside. With a children's mode that
  asks for a sharp picture and gives a star for it. German, English, Spanish
  and French.
tags:
  - "optics"
  - "physics"
  - "teaching"
  - "interactive"
---

## Why this exists {: #why }

An eye test ends with a number. Minus two and a quarter, cylinder minus
one at one seventy, add plus two. The customer nods, pays, and leaves with
no picture of what any of it meant. The optician knows exactly what it
meant and has thirty seconds to say it.

This is the picture. Light comes in from the left, the eye brings it to a
focus somewhere, and somewhere is either on the retina or it is not. Put a
lens in front and the focus moves. That is the whole of it, and it is worth
showing rather than saying, because the thing the customer wants to know is
not the number. It is whether they have been helped.

<div class="eopt"><noscript>The applet needs JavaScript. / Das Applet
braucht JavaScript.</noscript></div>

<script defer src="/media/eye-optics/applet.js"></script>

## What the model is {: #model }

A reduced eye. One refracting plane at the cornea with power $P$, a retina
at axial length $L$, and an interior of refractive index $n = 1.336$. The
cornea, iris and crystalline lens in the drawing are anatomy, there to make
it recognisable; all the refraction happens at the one plane, the way a
schoolbook reduced eye works.

An eye of normal length is in focus at infinity when its power is
$P = n/L$, which for $L = 24$ mm is 55.67 diopters. Make the eye longer and
the light focuses in front of the retina; that is short sight. The error at
the corneal plane is

$$R = \frac{n}{L} - P .$$

An eye 25.5 mm long comes out at $-3.27$ D, with its far point 30 cm in
front of it, and that is the number a contact lens has to carry, because a
contact lens sits at the cornea.

A spectacle lens does not. It sits about 12 mm in front, and the same
correction at a different distance is a different number:

$$F_\text{spectacle} = \frac{R}{1 + d\,R} .$$

That is the one piece of arithmetic in here that earns its keep in a shop.
A $-2.00$ spectacle is a $-1.95$ contact lens; a $+4.00$ spectacle is a
$+4.20$ contact lens. Plus lenses need more power at the eye and minus
lenses need less, and a customer who has been told their contact lens
"prescription is different" has usually been told it as if it were an
administrative fact rather than a geometric one.

The rays in the picture are traced paraxially as height-and-slope pairs
through the correcting lens, across the vertex distance, through the cornea
and down to the retina. Each one is named by where it crosses the pupil, so
every drawn ray is one the eye admits, and the spread where they land *is*
the blur circle. Nothing in the drawing asserts a blur; the blur is what
the rays do.

## The picture on the right {: #card }

We are looking at the eye from the side, which is the only view in which a
ray is a line. It is also the view in which the retina is edge-on, and the
retina is the entire question. So the card on the right is the other view:
what the eye in the drawing is seeing, at the size and the softness the
model says.

The blur circle is an angle, the card spans 2.2 degrees, and the three rows
subtend 0.70, 0.35 and 0.18 degrees. A Gaussian of standard deviation $D/4$
stands in for a uniform blur disc of diameter $D$, which is close enough
for a picture and honest about being a stand-in.

The same change has been made to the [optics lab](/projects/optics-lab/).
Its bench and its wall now carry a face-on view too, for the same reason:
you cannot see a projection screen from the side, and whether the image on
it is sharp was exactly what the station was about. While I was in there
the bench's lamp moved. It used to sit behind the object on the axis, which
makes the object a silhouette and makes the light look like it is being
pushed through the thing rather than coming off it. There is a sun above
and to the right now, and the object is lit from the front.

## Two ways to change anything {: #handles }

Every number in the model has a slider under the picture and a fat dot on the
thing it belongs to, and the two are the same number. Drag the lens up and
down for its power, or push it onto the eye and it becomes a contact lens.
Pull the retina to make the eye longer or shorter. Move what is being looked
at to change the distance. Drag the eye's own lens for the age, the cornea for
the astigmatism, the card on the right to turn the axis. Each dot is also a
focus stop, so Tab and the arrow keys reach all of it.

This is not decoration. **The hand goes to the thing, not to a slider labelled
with the thing**, which is the difference between a diagram and an instrument,
and in a shop it is the difference between showing somebody their eye and
showing them a control panel.

Keeping two routes to one number is also how they go wrong, so the browser
harness drags every handle in every state and fails if a slider and its dot
disagree. It found two real faults doing it: a drag could land between two
slider steps, leaving the slider showing one number while the model held
another, and the ageing eye offered a handle for an axial length its panel
deliberately hides. Both are fixed at the source — a drag now lands on the
slider's own grid, and the list of controls decides what is draggable.

The button in the top right corner is **full screen**, on this applet and on
the other two. That is the one that matters in a shop: the screen gets turned
round, and a picture that filled a column in a web page has to fill a monitor.
Making it do that turned up a third fault, which had been there all along — the
drawing took its scale from the width alone, so a stage much wider than it was
tall quietly cropped the top off, sun first. It now takes the scale from
whichever direction runs out first.

## What it does not do {: #limits }

**There is no acuity number.** A geometric blur circle overstates the loss
badly near focus, where the eye's own aberrations and the brain decide the
answer, and a number printed next to a real refraction has to be better
than that. The applet reports the residual defocus in diopters and the blur
angle in arcminutes. Those two it computes; an acuity it would be guessing.

**Astigmatism is drawn in one meridian.** A single cut through a scene
contains one meridian and has no second one to show, so the side view draws
the sphere meridian and says so. The cylinder lives in the card on the
right, where it belongs: as a smear along one direction, turning with the
axis. That is also where a customer recognises their own vision.

**The pupil is fixed at 4 mm** and the accommodation amplitude comes off a
straightened Duane curve, $A = 15 - 0.25\,\text{age}$. Both are population
averages and neither is anybody's own eye.

**Nothing here is a refraction.** It is a drawing of a model, for
explaining with. The measurement is still the measurement.

## The children's mode, and one honest cheat {: #kids }

A lens in front of an eye, a slider, and the letters go sharp or they do
not. A star for each one, kept in the browser, sent nowhere, with no timer
and nothing to compare against.

There is one deliberate simplification in it. A young eye accommodates
straight through a minus lens that is too strong, so "which lens makes it
sharp" would have every answer from the right one down to the end of the
slider — which is why a real refraction fogs the eye first. The children's
rounds hand over an eye that is already relaxed. Same state, no explaining
required, and the round then has one answer.

The rounds are short sight only, for the same reason read the other way: a
young long-sighted eye corrects its own error by accommodating, so that
round would award a star for touching nothing.

## How it is checked {: #proof }

Two harnesses, and they check different things.

`node tools/eye_optics_proof.js` loads the applet against a stub window and
checks the optics without a browser: the hand-worked values, that the
correction the readout asks for actually drives the residual to zero for
four different eyes on both spectacle and contact routes, that the vertex
conversion round-trips, that a young hyperope's accommodation equals its
own error plus the object vergence, that a 58-year-old at 40 cm needs a
+2.00 addition, and that an astigmatic eye needs its cylinder and not just
its sphere.

The check worth having is this one: **the readout and the picture are
computed twice, by separate routes, and have to agree.** The chips come
from vergence arithmetic and the drawing comes from the paraxial ray trace.
Over 4032 combinations of axial length, correction type, power, viewing
distance and age, the widest disagreement between the blur circle the
numbers claim and the spread the drawn rays actually land in is below
$10^{-9}$ mm. If those two ever drift apart, the picture is lying about the
number printed beside it.

The harness also holds the drawing to the arithmetic in one more place,
after a reader spotted that a perfectly corrected eye showed its focus
sitting just *behind* the retina. It did: the retina arc had been inset
slightly from the globe wall to keep a cosmetic gap, which put the drawn
retina half a millimetre in front of the plane the model computes with. The
proof now checks, at four axial lengths, that the arc meets `CORNEA_X + L`,
and that a corrected eye's focus dot lands on it. **A drawing that is a
little bit decorative about the one thing the applet is about is not a
drawing, it is a wrong answer.**

`tools/eye_dom_proof.html` checks the half that needs a browser. Most of it
is routine, except for one thing that is not: the astigmatic smear has to
be turned to the axis, `feGaussianBlur` only blurs along x and y, and the
coordinate space a filter works in is something browsers have disagreed
about. So the applet nests the rotation outside the filter, and the harness
asserts that the nesting is still there and still carries the two standard
deviations in the order the drawing depends on. I got that order wrong once
by reasoning about it and right by rendering both and looking.

## Für den Laden {: #laden }

*Auf Deutsch, für das Gespräch am Stuhl.* Oben links wählen Sie zwischen
**Beratung** und **Kindermodus**, oben rechts die Sprache. In der Beratung
stellen Sie links ein, was das Auge hat, und rechts daneben, womit es
korrigiert wird.

**Alles davon geht auch direkt im Bild: jeder dicke Punkt sitzt auf dem Ding,
das er verändert.** Das Glas zieht man stärker oder schwächer, so wie man ein
Messglas wählt, und schiebt es auf das Auge, dann ist es eine Kontaktlinse.
An der Netzhaut zieht man das Auge länger oder kürzer, am Betrachteten die
Entfernung, an der Augenlinse das Alter, an der Hornhaut die Verkrümmung und
an der Karte rechts die Achse. Oben rechts im Bild ist der **Vollbild**-Knopf
— dafür, dass Sie den Schirm umdrehen. Escape beendet es wieder.

Drei Dinge, die sich am Bild schneller erklären als mit Worten. Erstens:
Der Brennpunkt liegt vor oder hinter der Netzhaut, und das Glas schiebt
ihn dorthin, wo er hingehört. Zweitens: Die Zahl auf der Kontaktlinse ist
eine andere als die auf der Brille, weil zwölf Millimeter Abstand eine
andere Stärke verlangen, und das Applet rechnet beide nebeneinander aus.
Drittens: Bei Hornhautverkrümmung verschmiert das Bild in eine Richtung,
und die Karte rechts dreht sich mit der Achse mit — daran erkennen
Kundinnen und Kunden ihr eigenes Sehen oft sofort wieder.

Der Kindermodus braucht keine Begleitung. Ein Regler, ein scharfes Bild,
ein Stern. Nichts wird gemessen, nichts verglichen, nichts verlässt den
Browser.
