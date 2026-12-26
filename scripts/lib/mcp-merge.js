'use strict';

/**
 * mcp-merge.js — 하네스 MCP 서버를 사용자의 settings/mcp.json 에 합친다.
 *
 * mcp.json 은 하네스만의 파일이 아니다. 사용자가 추가하거나 고친 서버와 다른 최상위 키는 그대로 두고,
 * 이전에 하네스가 넣은 뒤 손대지 않은 서버만 갱신하거나 뺀다.
 */

const { isDeepStrictEqual } = require('util');

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * @param {string|null} existingText 지금 mcp.json 내용(없으면 null)
 * @param {Object} servers 이번에 넣을 하네스 서버
 * @param {Object} previous 이전 설치가 넣은 하네스 서버(매니페스트 기록)
 * @returns {{error: string}|{config: Object, owned: Object, kept: string[], conflicts: string[]}}
 *   owned: 하네스가 넣은 서버, kept: 그대로 둔 사용자 서버, conflicts: 그중 하네스 서버와 이름이 겹친 것
 */
function mergeMcpConfig(existingText, servers, previous = {}) {
  let current = {};
  if (existingText !== null && existingText.trim() !== '') {
    try { current = JSON.parse(existingText); } catch (e) { return { error: e.message }; }
    if (!isObject(current)) return { error: 'top level is not an object' };
    if (current.mcpServers !== undefined && !isObject(current.mcpServers)) return { error: '"mcpServers" is not an object' };
  }
  const isUntouched = ([name, def]) => Object.hasOwn(previous, name) && isDeepStrictEqual(previous[name], def);
  const userServers = Object.fromEntries(Object.entries(current.mcpServers || {}).filter((entry) => !isUntouched(entry)));
  const owned = Object.fromEntries(Object.entries(servers).filter(([name]) => !Object.hasOwn(userServers, name)));
  const kept = Object.keys(userServers);
  return {
    config: { ...current, mcpServers: { ...userServers, ...owned } },
    owned,
    kept,
    conflicts: kept.filter((name) => Object.hasOwn(servers, name)),
  };
}

module.exports = { mergeMcpConfig };
