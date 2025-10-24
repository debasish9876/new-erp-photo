import axios from 'axios';

// Load cookies from environment variables (set in Vercel dashboard)
const COOKIE_HEADER = [
  process.env.COOKIE_ANTIFORGERY || "",
  process.env.COOKIE_TEMPDATA || "",
  process.env.COOKIE_USER_LOGIN || ""
].filter(Boolean).join("; ");

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');
  
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const rollno = req.query.rollno;
  
  if (!rollno) {
    return res.status(400).json({ error: 'rollno parameter is required' });
  }

  try {
    const url = `https://gietuerp.in/Student/GetStudentImage?rollno=${encodeURIComponent(rollno)}`;
    
    const resp = await axios.get(url, {
      responseType: 'arraybuffer',
      headers: {
        'Cookie': COOKIE_HEADER,
        'User-Agent': 'ImageProxy/1.0'
      },
      timeout: 15000
    });

    // Forward content-type if provided, otherwise default to image/jpeg
    const contentType = resp.headers['content-type'] || 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    
    // Optional: caching headers for the public clients
    res.setHeader('Cache-Control', 'public, max-age=3600');
    
    res.status(200).send(resp.data);
    
  } catch (err) {
    console.error('Fetch error:', err.message || err);
    
    if (err.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      return res.status(err.response.status).json({ 
        error: 'Unable to fetch image from source',
        message: 'Student not found or invalid roll number'
      });
    } else if (err.request) {
      // The request was made but no response was received
      return res.status(504).json({ 
        error: 'Gateway timeout',
        message: 'Unable to reach the image server'
      });
    } else {
      // Something happened in setting up the request
      return res.status(500).json({ 
        error: 'Internal server error',
        message: err.message
      });
    }
  }
}