# Tactics

A chess trainer for the phone. Tactics: add your own PGN files and train them with spaced repetition, at random or by motif; also has Puzzle storm and Knight dash. Openings: lines as stones on a hand-drawn map, with short explanations and reviews, in the order in which you meet them in your own games. Works offline once it has been opened from the home screen with internet.

Your files and progress stay on your device. Nothing is uploaded. If you type in a Lichess or Chess.com username, the app reads that player's public games straight from that site to put the lines you meet most often first.

## Third-party parts

- [Stockfish.js 10](https://github.com/nmrugg/stockfish.js), GPL-3.0, see `stockfish-license.txt`
- [chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause
- Chess pieces "Staunty" by sadsnake1 (from [lila](https://github.com/lichess-org/lila)), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), cropped and with a darker outline. `pieces.css` stays under that licence. They are the reserve: the app gets the chess.com pieces from chess.com to your phone the first time it is online, they are not in this repository
- Geist, Newsreader and Montserrat typefaces, SIL Open Font License 1.1
- Puzzle storm uses puzzles from the [Lichess puzzle database](https://database.lichess.org/#puzzles), CC0
