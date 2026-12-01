# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person: the owner. Uses it equally in the gym between sets (phone in hand, quick entry) and at home with the phone propped on the floor, filming bodyweight sets and physique photos. Hebrew speaker; UI is Hebrew, right-to-left.

## Product Purpose

Rank exercises, nothing else. No workout programs, no plans, no coaching schedule. Enter a lift (or film a set) and get a rank tier; see every muscle's rank on a body map.

## Positioning

A pure ranking instrument: a large exercise database scored against strength standards, a camera that counts reps and grades form on-device, and a physique grade from a photo. It never tells you what to train.

## Operating Context

- Gym: quick search, type weight and reps, see the tier, save.
- Home: phone on the floor, camera counts reps and speaks the count, then shows form grade and rank.
- Physique: front photo with a timer or uploaded image.
- Data lives only in the browser (localStorage). Hosted on GitHub Pages as a PWA.

## Capabilities and Constraints

- 126 exercises, each with one intermediate standard (1RM ÷ bodyweight, reps, or seconds); female scaling per body region.
- Eight rank tiers: ברזל, ברונזה, כסף, זהב, פלטינה, יהלום, אליט, אגדה.
- Home screen: body map, front and back side by side, every muscle colored by its rank, plus the overall rank.
- Camera rep counting and form scoring via MediaPipe pose (runs on the phone; no video leaves the device).
- Physique grade measures proportions only (shoulder:waist, symmetry), not muscle mass or body fat.
- Static HTML/CSS/JS, no build step.

## Evidence on Hand

No real population data: percentiles are an estimate and must stay labeled as such.

## Product Principles

1. Rank, don't prescribe.
2. Honest numbers: say what a score measures and what it cannot.
3. One-handed and fast in the gym; readable from a distance when filming.
