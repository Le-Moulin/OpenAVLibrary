// SPDX-License-Identifier: Apache-2.0
import data from './bundle.mjs'
import {endpoint} from './api.mjs'
import {review,prune} from './review.mjs'
const serve=endpoint(data,review)
export default {
  fetch:serve,
  async scheduled(_event,env){ await prune(env) }
}
