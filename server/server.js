const express = require("express");
const app = express();
const finch = require("@tryfinch/finch-api");
const { scryptSync, createDecipheriv } = require("node:crypto");
const { Buffer } = require("node:buffer");
const cors = require("cors");
const sqlite3 = require("sqlite3");
const { open } = require("sqlite");
const jwt = require("jwt-simple");
const port = 8080;
require("dotenv").config();

app.use(cors());
app.use(express.json());

// need docker to compose both client and server
// need to configure docker to talk between client and server
// configure docker dev?????
// set client url and server url in .env file

// get access token
// hash with bcrypt
// store in sqlite

// maybe we use a simple node server...ugh
// trying to connect this and vue is a lot for a non-paid gig LOL

// ENV should have
// - client id
// - client secret
// - bcrypt secret
// - client host
// - server host
// - redirect url
// - customer name
// - customer id

app.once(async () => {
  open({
    filename: process.env.DB_PATH,
    driver: sqlite3.Database,
  }).then((db) => {
    db.all("CREATE TABLE IF NOT EXISTS ACCESS (access_token TEXT)");
  });
});

app.get("/test-docker", (req, res) => {
  res.send("It's working!");
});

app.get("/connect", async (req, res) => {
  const client = new finch.Finch({
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
  });
  try {
    const connectRes = await client.connect.sessions.new({
      products: ["company", "directory", "individual", "employment"],
      customer_id: process.env.CUSTOMER_ID,
      customer_name: process.env.CUSTOMER_NAME,
      minutes_to_expire: 43200,
      redirect_uri: process.env.REDIRECT,
      sandbox: "finch",
    });
    res.status(200); //
    res.send(connectRes.connect_url);
  } catch (err) {
    console.log(err);
    res.status(400);
  }
});

app.post("/access-token", async (req, res) => {
  const code = req.body["code"]; // check this...
  const client = new finch.Finch({
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
  });
  try {
    const access = await client.accessTokens.create({
      client_id: process.env.CLIENT_ID,
      client_secret: process.env.CLIENT_SECRET,
      code,
    });
    open({
      filename: process.env.DB_PATH, // fix these
      driver: sqlite3.Database,
    }).then(async (db) => {
      await db.all(
        "INSERT INTO ACCESS (access_token) VALUES (?)",
        jwt.encode(access.access_token, process.env.CRYPT_SECRET),
      );
    });
  } catch (err) {
    console.log(err);
    res.status(400);
  }
});

app.get("/company", async (req, res) => {
  open({
    filename: process.env.DB_PATH, // fix these
    driver: sqlite3.Database,
  }).then((db) => {
    db.get("SELECT * from ACCESS limit 1").then(({ access_token }) => {
      const token = jwt.decode(access_token, process.env.CRYPT_SECRET);
      const client = new finch.Finch({
        accessToken: token,
      });
      client.hris.company
        .retrieve()
        .then((org) => {
          res.status(200);
          res.json(org);
        })
        .catch((err) => {
          console.log(err);
          res.status(400);
          // some error handling
        });
    });
  });
});

app.get("/directory", async (req, res) => {
  open({
    filename: process.env.DB_PATH, // fix these
    driver: sqlite3.Database,
  }).then((db) => {
    db.get("SELECT * from ACCESS limit 1").then(({ access_token }) => {
      const token = jwt.decode(access_token, process.env.CRYPT_SECRET);
      const client = new finch.Finch({
        accessToken: token,
      });
      client.hris.directory.list()
        .then((list) => {
          res.status(200);
          res.json(list.individuals);
        })
        .catch((err) => {
          console.log(err);
          res.status(400);
          // some error handling
        });
    });
  });
});

app.get("/individual", async (req, res) => {
  open({
    filename: process.env.DB_PATH, // fix these
    driver: sqlite3.Database,
  }).then((db) => {
    db.get("SELECT * from ACCESS limit 1").then(({ access_token }) => {
      const token = jwt.decode(access_token, process.env.CRYPT_SECRET);
      const client = new finch.Finch({
        accessToken: token,
      });
      client.hris.individuals.retrieveMany()
        .then((ppl) => {
          res.status(200);
          res.json([...ppl.iterPages()]); // not sure if this will work hehe
        })
        .catch((err) => {
          console.log(err);
          res.status(400);
          // some error handling
        });
    });
  });
});

app.get("/employment", async (req, res) => {
  open({
    filename: process.env.DB_PATH, // fix these
    driver: sqlite3.Database,
  }).then((db) => {
    db.get("SELECT * from ACCESS limit 1").then(({ access_token }) => {
      const token = jwt.decode(access_token, process.env.CRYPT_SECRET);
      const client = new finch.Finch({
        accessToken: token,
      });
      client.hris.employments.retrieveMany({"requests": [{ individual_id: 'individual_id' }]}) // need to call individuals first here and then gather ids....
        .then((org) => {
          res.status(200);
          res.json(org);
        })
        .catch((err) => {
          console.log(err);
          res.status(400);
          // some error handling
        });
    });
  });
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
