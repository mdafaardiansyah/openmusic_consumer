require('dotenv').config();
const amqp = require('amqplib');
const MailSender = require('./MailSender');
const PlaylistsService = require('./PlaylistsService');

const init = async () => {
  console.log('Connecting to RabbitMQ:', process.env.RABBITMQ_SERVER);
  const connection = await amqp.connect(process.env.RABBITMQ_SERVER);
  console.log('Connected to RabbitMQ successfully');
  
  const channel = await connection.createChannel();
  console.log('Channel created successfully');

  const queue = 'export:playlists';

  await channel.assertQueue(queue, {
    durable: true,
  });
  console.log(`Queue '${queue}' asserted successfully`);

  // Set prefetch to 1 to process one message at a time
  await channel.prefetch(1);
  console.log('Prefetch set to 1');

  const playlistsService = new PlaylistsService();
  const mailSender = new MailSender();

  const consumerTag = await channel.consume(queue, async (message) => {
    console.log('Received message:', message ? 'YES' : 'NO');
    if (message) {
      console.log('Message content:', message.content.toString());
    }
    
    try {
      const { playlistId, targetEmail } = JSON.parse(message.content.toString());

      console.log(`Processing export for playlist: ${playlistId}`);
      console.log(`Target email: ${targetEmail}`);

      // Get playlist data from database
      const playlistData = await playlistsService.getPlaylistWithSongs(playlistId);
      console.log(`Retrieved playlist: ${playlistData.playlist.name} with ${playlistData.playlist.songs.length} songs`);

      // Send email with actual playlist data
      await mailSender.sendEmail(targetEmail, JSON.stringify(playlistData, null, 2));

      console.log('Email sent successfully');
      channel.ack(message);
    } catch (error) {
      console.error('Error processing message:', error);
      channel.nack(message, false, false);
    }
  }, {
    noAck: false
  });

  console.log('Consumer registered with tag:', consumerTag.consumerTag);
  console.log('Consumer is running. Waiting for messages...');
};

init().catch(console.error);