import { repositoryContract } from './contracts'
import { createInMemoryRepositories } from './in-memory'

repositoryContract(createInMemoryRepositories)
