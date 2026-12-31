# Tactics

A chess tactics trainer for the phone. Add your own PGN files and train them with spaced repetition, at random or by motif. Every file is a road on its own hand-drawn map. The book "My mistakes" is made from your own games: Stockfish looks for missed mates, missed wins, lost pieces and missed defences on the phone. Lessons with playable examples and their own reviews go with two books that are locked with a code. Also has Puzzle storm, Knight dash, Endgames and Beat the clock, and a Stockfish analysis after each puzzle. Works offline once it has been opened from the home screen with internet.

Your files and progress stay on your device. No files, names or progress are uploaded. The Stockfish analysis asks the [Lichess cloud evaluations](https://lichess.org/api) for the position on the board, and nothing else. If you type in a Lichess or Chess.com username, the app reads that player's public games of the last 6 months straight from that site.

## Third-party parts

- [Stockfish.js](https://github.com/nmrugg/stockfish.js) 10 (`stockfish.js`) and 19.0.2 lite single-threaded (`sf19.js`, `sf19.wasm`, unchanged files), GPL-3.0, see `stockfish-license.txt`
- [Maia-3](https://github.com/CSSLab/maia3) 5M by the CSSLab, University of Toronto (`maia3.bin`, its numbers rounded to 8 bits; `maia3.c`, `maia3.wasm` and `maia.js` run it), AGPL-3.0, see `maia-license.txt`. In "My mistakes" it plays the opponent the way people of that rating do
- [chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause
- Chess pieces "Staunty" by sadsnake1 (from [lila](https://github.com/lichess-org/lila)), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), cropped and with a darker outline. `pieces.css` stays under that licence. They are the reserve: the app gets the chess.com pieces from chess.com to your phone the first time it is online, they are not in this repository
- Geist, Newsreader and Montserrat typefaces, SIL Open Font License 1.1
- Puzzle storm uses puzzles from the [Lichess puzzle database](https://database.lichess.org/#puzzles), CC0
