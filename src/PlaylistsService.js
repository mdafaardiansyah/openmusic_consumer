const { Pool } = require('pg');

class PlaylistsService {
  constructor() {
    this._pool = new Pool({
      user: process.env.PGUSER,
      host: process.env.PGHOST,
      database: process.env.PGDATABASE,
      password: process.env.PGPASSWORD,
      port: process.env.PGPORT,
    });
  }

  async getPlaylistById(playlistId) {
    const query = {
      text: 'SELECT id, name FROM playlists WHERE id = $1',
      values: [playlistId],
    };

    const result = await this._pool.query(query);
    
    if (!result.rows[0]) {
      throw new Error(`Playlist with id ${playlistId} not found`);
    }
    
    return result.rows[0];
  }

  async getPlaylistSongs(playlistId) {
    const query = {
      text: `SELECT s.id, s.title, s.performer 
             FROM songs s 
             INNER JOIN playlist_songs ps ON s.id = ps.song_id 
             WHERE ps.playlist_id = $1`,
      values: [playlistId],
    };

    const result = await this._pool.query(query);
    return result.rows;
  }

  async getPlaylistWithSongs(playlistId) {
    const playlist = await this.getPlaylistById(playlistId);
    const songs = await this.getPlaylistSongs(playlistId);

    return {
      playlist: {
        id: playlist.id,
        name: playlist.name,
        songs,
      },
    };
  }
}

module.exports = PlaylistsService;