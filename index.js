const express = require('express');
const { MongoClient } = require('mongodb');
const app = express();
const port = 3000;

const url = 'mongodb://localhost:27017';
const client = new MongoClient(url);
const dbName = 'geo';

let db;
let collection;

app.set('view engine', 'pug');
app.set('views', './views'); 

app.use('/static', express.static('public'));

async function connectToDatabase() {
  try {
    await client.connect();
    console.log('Connected successfully to MongoDB');
    db = client.db(dbName);
    collection = db.collection('equip');
  } catch (error) {
    console.error('Database connection failed', error);
  }
}

app.get('/geo-search', (req, res) => {
  res.send(`
    <form action="/geo-search-results" method="get">
      <label for="longitude">Longitude:</label>
      <input type="text" id="longitude" name="longitude" required><br>
      <label for="latitude">Latitude:</label>
      <input type="text" id="latitude" name="latitude" required><br>
      <label for="radius">Radius (in km):</label>
      <input type="text" id="radius" name="radius" required><br>
      <button type="submit">Search</button>
    </form>
  `);
});

app.get('/geo-search-results', async (req, res) => {
  const { longitude, latitude, radius } = req.query;
  if (!longitude || !latitude || !radius) {
    return res.status(400).send('Missing parameters!');
  }

  try {
    const lon = parseFloat(longitude);
    const lat = parseFloat(latitude);
    const rad = parseFloat(radius);

    const query = {
      geometry: {
        "$geoWithin": {
          $center: [[lon, lat], rad]
        }
      }
    };

    const docs = await collection.find(query).toArray();
    console.log("Found " + docs.length + " record(s):");
    console.dir(docs);

    res.render('geo-search-results', {
      results: docs
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Error occurred during search');
  }
});

app.get('/geo-search-results-json', async (req, res) => {
  const { longitude, latitude, radius } = req.query;
  if (!longitude || !latitude || !radius) {
    return res.status(400).send('Missing parameters!');
  }

  try {
    const lon = parseFloat(longitude);
    const lat = parseFloat(latitude);
    const rad = parseFloat(radius);

    const query = {
      geometry: {
        "$geoWithin": {
          $center: [[lon, lat], rad]
        }
      }
    };

    const docs = await collection.find(query).toArray();
    console.log("Found " + docs.length + " record(s):");
    console.dir(docs);

    res.end(JSON.stringify({
      "type": "FeatureCollection",
      "crs": { 
        "type": "name", 
        "properties": { "name": "urn:ogc:def:crs:OGC:1.3:CRS84" } 
      },
      "features": docs
    }));
  } catch (error) {
    console.error(error);
    res.status(500).send('Error occurred during search');
  }
});

async function startServer() {
  await connectToDatabase();
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

startServer().catch(console.error);
