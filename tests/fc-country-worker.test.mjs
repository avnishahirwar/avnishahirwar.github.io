import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../workers/fc-country-geo/worker.mjs';

function request({method='GET',url='https://geo.friendlycalculator.in/country',origin='https://friendlycalculator.in',cf={country:'IN',continent:'AS'}}={}) {
  return {method,url,headers:new Headers(origin?{Origin:origin}:{}),cf};
}

test('returns only country-level metadata to an allowed site origin',async()=>{
  const response=await worker.fetch(request({cf:{country:'CN',continent:'AS'}}));
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://friendlycalculator.in');
  const data=await response.json();
  assert.deepEqual(data,{countryCode:'CN',continentCode:'AS',source:'cloudflare-edge',detected:true});
  assert.equal('ip' in data,false);
  assert.equal('city' in data,false);
});

test('allows the www site origin',async()=>{
  const response=await worker.fetch(request({origin:'https://www.friendlycalculator.in'}));
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://www.friendlycalculator.in');
});

test('rejects browser reads from unrelated origins',async()=>{
  const response=await worker.fetch(request({origin:'https://example.com'}));
  assert.equal(response.status,403);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),null);
});

test('supports CORS preflight from the production origin',async()=>{
  const response=await worker.fetch(request({method:'OPTIONS'}));
  assert.equal(response.status,204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://friendlycalculator.in');
});

test('returns not found for unsupported routes and rejects write methods',async()=>{
  const route=await worker.fetch(request({url:'https://geo.friendlycalculator.in/other'}));
  assert.equal(route.status,404);
  const method=await worker.fetch(request({method:'POST'}));
  assert.equal(method.status,405);
});

test('returns a safe null country when edge metadata is unavailable or unknown',async()=>{
  const response=await worker.fetch(request({cf:{}}));
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.countryCode,null);
  assert.equal(data.detected,false);
  for (const unknown of ['XX','T1']) {
    const unknownResponse=await worker.fetch(request({cf:{country:unknown}}));
    const unknownData=await unknownResponse.json();
    assert.equal(unknownData.countryCode,null);
    assert.equal(unknownData.detected,false);
  }
});
