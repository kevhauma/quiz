-- Avatars were renumbered into people, animals, plants, others; past standings follow their files.
update results set standings =
  replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(standings,
    '"05-robot.', '"22-robot.'),
    '"06-bot-round.', '"05-bald.'),
    '"17-sunflower.', '"18-sunflower.'),
    '"18-tulip.', '"19-tulip.'),
    '"19-daisy.', '"20-daisy.'),
    '"20-cactus.', '"21-cactus.'),
    '"21-alien.', '"23-alien.'),
    '"22-ghost.', '"24-ghost.'),
    '"23-astronaut.', '"06-anime.'),
    '"24-unicorn.', '"17-unicorn.');
