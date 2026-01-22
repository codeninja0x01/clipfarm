// test/api-test.ts
import { buildServer } from '../src/api/server';

/**
 * API Integration Test
 *
 * Tests the render API endpoint with valid and invalid requests.
 * Requires Redis to be running for queue operations.
 */
async function runTests() {
  const server = buildServer();
  await server.ready();

  console.log('Running API integration tests...\n');
  let passed = 0;
  let failed = 0;

  // Test 1: Health check
  {
    const response = await server.inject({
      method: 'GET',
      url: '/health',
    });
    if (response.statusCode === 200 && JSON.parse(response.payload).status === 'ok') {
      console.log('✓ Health check returns 200');
      passed++;
    } else {
      console.log('✗ Health check failed');
      failed++;
    }
  }

  // Test 2: Valid render request returns 202
  {
    const validRequest = {
      templateId: 'educational-16x9',
      version: '1.0.0',
      fps: 30,
      textBlocks: [
        { id: 'title', text: 'Test Title' },
      ],
    };

    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/render',
      payload: validRequest,
    });

    if (response.statusCode === 202) {
      const body = JSON.parse(response.payload);
      if (body.jobId && body.statusUrl) {
        console.log('✓ Valid request returns 202 with jobId');
        passed++;
      } else {
        console.log('✗ Valid request missing jobId or statusUrl');
        failed++;
      }
    } else {
      console.log('✗ Valid request did not return 202:', response.payload);
      failed++;
    }
  }

  // Test 3: Invalid schema returns 400
  {
    const invalidRequest = {
      templateId: 'educational-16x9',
      // Missing version
      textBlocks: [],
    };

    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/render',
      payload: invalidRequest,
    });

    if (response.statusCode === 400) {
      console.log('✓ Missing version returns 400');
      passed++;
    } else {
      console.log('✗ Missing version did not return 400');
      failed++;
    }
  }

  // Test 4: Unknown template returns 400
  {
    const unknownTemplate = {
      templateId: 'nonexistent-template',
      version: '1.0.0',
      textBlocks: [],
    };

    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/render',
      payload: unknownTemplate,
    });

    if (response.statusCode === 400) {
      const body = JSON.parse(response.payload);
      if (body.error.includes('Unknown template')) {
        console.log('✓ Unknown template returns 400 with clear error');
        passed++;
      } else {
        console.log('✗ Unknown template error not clear:', body.error);
        failed++;
      }
    } else {
      console.log('✗ Unknown template did not return 400');
      failed++;
    }
  }

  // Test 5: Duration limit exceeded returns 400
  {
    const longDuration = {
      templateId: 'educational-16x9',
      version: '1.0.0',
      targetDurationFrames: 999999, // Way over limit
      textBlocks: [],
    };

    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/render',
      payload: longDuration,
    });

    if (response.statusCode === 400) {
      const body = JSON.parse(response.payload);
      if (body.code === 'DURATION_ERROR') {
        console.log('✓ Duration limit returns 400 with DURATION_ERROR');
        passed++;
      } else {
        console.log('✗ Duration error code not correct:', body.code);
        failed++;
      }
    } else {
      console.log('✗ Duration limit did not return 400');
      failed++;
    }
  }

  // Test 6: Duplicate block IDs returns 400
  {
    const duplicateIds = {
      templateId: 'educational-16x9',
      version: '1.0.0',
      textBlocks: [
        { id: 'same-id', text: 'First' },
        { id: 'same-id', text: 'Second' },
      ],
    };

    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/render',
      payload: duplicateIds,
    });

    if (response.statusCode === 400) {
      const body = JSON.parse(response.payload);
      if (body.code === 'CONTRADICTORY_ERROR' && body.error.includes('Duplicate')) {
        console.log('✓ Duplicate IDs returns 400 with CONTRADICTORY_ERROR');
        passed++;
      } else {
        console.log('✗ Duplicate ID error not correct:', body);
        failed++;
      }
    } else {
      console.log('✗ Duplicate IDs did not return 400');
      failed++;
    }
  }

  // Test 7: GET /jobs/:id with non-existent job returns 404
  {
    const fakeJobId = '00000000-0000-0000-0000-000000000000';
    const response = await server.inject({
      method: 'GET',
      url: `/api/v1/jobs/${fakeJobId}`,
    });

    if (response.statusCode === 404) {
      const body = JSON.parse(response.payload);
      if (body.error.includes('not found')) {
        console.log('✓ Non-existent job returns 404');
        passed++;
      } else {
        console.log('✗ 404 error message not clear');
        failed++;
      }
    } else {
      console.log('✗ Non-existent job did not return 404');
      failed++;
    }
  }

  // Test 8: GET /jobs/:id with invalid UUID format returns 400
  {
    const response = await server.inject({
      method: 'GET',
      url: '/api/v1/jobs/not-a-uuid',
    });

    if (response.statusCode === 400) {
      console.log('✓ Invalid UUID format returns 400');
      passed++;
    } else {
      console.log('✗ Invalid UUID did not return 400:', response.statusCode);
      failed++;
    }
  }

  // Test 9: Submit job then query status
  {
    // First submit a job
    const validRequest = {
      templateId: 'educational-16x9',
      version: '1.0.0',
      fps: 30,
      textBlocks: [{ id: 'title', text: 'Status Test' }],
    };

    const submitResponse = await server.inject({
      method: 'POST',
      url: '/api/v1/render',
      payload: validRequest,
    });

    if (submitResponse.statusCode === 202) {
      const { jobId } = JSON.parse(submitResponse.payload);

      // Now query the status
      const statusResponse = await server.inject({
        method: 'GET',
        url: `/api/v1/jobs/${jobId}`,
      });

      if (statusResponse.statusCode === 200) {
        const status = JSON.parse(statusResponse.payload);
        if (
          status.jobId === jobId &&
          status.status === 'waiting' &&
          status.request.templateId === 'educational-16x9'
        ) {
          console.log('✓ Submitted job status queryable');
          passed++;
        } else {
          console.log('✗ Job status data incorrect:', status);
          failed++;
        }
      } else {
        console.log('✗ Job status query failed:', statusResponse.statusCode);
        failed++;
      }
    } else {
      console.log('✗ Could not submit job for status test');
      failed++;
    }
  }

  // Test 10: GET /jobs list endpoint works
  {
    const response = await server.inject({
      method: 'GET',
      url: '/api/v1/jobs?limit=5',
    });

    if (response.statusCode === 200) {
      const body = JSON.parse(response.payload);
      if (Array.isArray(body.jobs) && typeof body.total === 'number') {
        console.log('✓ Jobs list endpoint returns array');
        passed++;
      } else {
        console.log('✗ Jobs list format incorrect');
        failed++;
      }
    } else {
      console.log('✗ Jobs list endpoint failed:', response.statusCode);
      failed++;
    }
  }

  // Summary
  console.log(`\n${passed} passed, ${failed} failed`);

  await server.close();
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
